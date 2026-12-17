import fs from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";

const MODELS_DIR = path.resolve(process.cwd(), "public", "models");
const TEX_DIR = path.resolve(process.cwd(), "public", "textures");

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

function readTex(name) {
  return fs.readFileSync(path.join(TEX_DIR, name));
}

function computeNormals(positions, indices) {
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i] * 3;
    const ib = indices[i + 1] * 3;
    const ic = indices[i + 2] * 3;
    const ax = positions[ia], ay = positions[ia + 1], az = positions[ia + 2];
    const bx = positions[ib], by = positions[ib + 1], bz = positions[ib + 2];
    const cx = positions[ic], cy = positions[ic + 1], cz = positions[ic + 2];
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    normals[ia] += nx; normals[ia + 1] += ny; normals[ia + 2] += nz;
    normals[ib] += nx; normals[ib + 1] += ny; normals[ib + 2] += nz;
    normals[ic] += nx; normals[ic + 1] += ny; normals[ic + 2] += nz;
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    normals[i] /= len;
    normals[i + 1] /= len;
    normals[i + 2] /= len;
  }
  return normals;
}

// Lofted smooth aerodynamic fuselage / canopy shell along Z axis
function createLoftedShell(stations, segs = 20, uvScale = 12) {
  // stations: Array<{ z, yCenter, rx, ryTop, ryBot }>
  const pos = [];
  const uvs = [];
  const idx = [];

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s];
    const v = s / (stations.length - 1);
    for (let k = 0; k <= segs; k++) {
      const th = (k / segs) * Math.PI * 2;
      const c = Math.cos(th);
      const sn = Math.sin(th);
      const x = c * st.rx;
      const y = st.yCenter + (sn >= 0 ? sn * st.ryTop : sn * st.ryBot);
      pos.push(x, y, st.z);
      uvs.push((k / segs) * 2, v * uvScale * 0.18);
    }
  }

  const stride = segs + 1;
  for (let s = 0; s < stations.length - 1; s++) {
    for (let k = 0; k < segs; k++) {
      const a = s * stride + k;
      const b = a + 1;
      const c = (s + 1) * stride + k;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  // Front & rear end caps
  const firstCenter = pos.length / 3;
  pos.push(0, stations[0].yCenter, stations[0].z);
  uvs.push(0.5, 0);
  for (let k = 0; k < segs; k++) {
    idx.push(firstCenter, k, k + 1);
  }

  const lastStart = (stations.length - 1) * stride;
  const lastCenter = pos.length / 3;
  pos.push(0, stations[stations.length - 1].yCenter, stations[stations.length - 1].z);
  uvs.push(0.5, 1);
  for (let k = 0; k < segs; k++) {
    idx.push(lastCenter, lastStart + k + 1, lastStart + k);
  }

  const positions = new Float32Array(pos);
  const indices = new Uint16Array(idx);
  const normals = computeNormals(positions, indices);
  return { positions, normals, uvs: new Float32Array(uvs), indices };
}

// Swept tapered carbon arm along +Z (0 -> len)
function createTaperedArm(len, wRoot, wTip, hRoot, hTip) {
  const stations = [
    { z: 0, yCenter: 0, rx: wRoot * 0.5, ryTop: hRoot * 0.5, ryBot: hRoot * 0.5 },
    { z: len * 0.25, yCenter: 0.002, rx: wRoot * 0.45, ryTop: hRoot * 0.48, ryBot: hRoot * 0.48 },
    { z: len * 0.72, yCenter: 0.006, rx: wTip * 0.54, ryTop: hTip * 0.52, ryBot: hTip * 0.52 },
    { z: len, yCenter: 0.008, rx: wTip * 0.5, ryTop: hTip * 0.5, ryBot: hTip * 0.5 },
  ];
  return createLoftedShell(stations, 12, 16);
}

function createChamferBox(w, h, d, bevel = 0.0012, uvScale = 18) {
  const b = Math.min(bevel, w * 0.22, h * 0.25, d * 0.22);
  const hw = w / 2 - b;
  const hd = d / 2 - b;
  const pts = [
    [-hw, -hd - b],
    [hw, -hd - b],
    [hw + b, -hd],
    [hw + b, hd],
    [hw, hd + b],
    [-hw, hd + b],
    [-hw - b, hd],
    [-hw - b, -hd],
  ];
  return extrudeProfileXZ(pts, h, b * 0.45, uvScale);
}

function extrudeProfileXZ(pts, height, chamfer = 0.0008, uvScale = 18) {
  const n = pts.length;
  const pos = [];
  const uvs = [];
  const idx = [];
  const hh = height / 2;
  const c = Math.min(chamfer, height * 0.25);

  let cx = 0, cz = 0;
  for (const [x, z] of pts) { cx += x; cz += z; }
  cx /= n; cz /= n;

  const inset = (p, amt) => {
    const dx = p[0] - cx, dz = p[1] - cz;
    const len = Math.hypot(dx, dz) || 1;
    const s = Math.max(0.1, (len - amt) / len);
    return [cx + dx * s, cz + dz * s];
  };
  const innerPts = pts.map((p) => inset(p, c));
  const rings = [
    { y: -hh, p: innerPts },
    { y: -hh + c, p: pts },
    { y: hh - c, p: pts },
    { y: hh, p: innerPts },
  ];

  for (let r = 0; r < 3; r++) {
    const r0 = rings[r], r1 = rings[r + 1];
    for (let i = 0; i < n; i++) {
      const ni = (i + 1) % n;
      const base = pos.length / 3;
      const [x0, z0] = r0.p[i], [x1, z1] = r0.p[ni];
      const [x2, z2] = r1.p[ni], [x3, z3] = r1.p[i];
      pos.push(x0, r0.y, z0, x1, r0.y, z1, x2, r1.y, z2, x3, r1.y, z3);
      uvs.push(x0 * uvScale, z0 * uvScale, x1 * uvScale, z1 * uvScale, x2 * uvScale, z2 * uvScale, x3 * uvScale, z3 * uvScale);
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
  }

  const topC = pos.length / 3;
  pos.push(cx, hh, cz); uvs.push(cx * uvScale, cz * uvScale);
  for (let i = 0; i < n; i++) { pos.push(innerPts[i][0], hh, innerPts[i][1]); uvs.push(innerPts[i][0] * uvScale, innerPts[i][1] * uvScale); }
  for (let i = 0; i < n; i++) idx.push(topC, topC + 1 + ((i + 1) % n), topC + 1 + i);

  const botC = pos.length / 3;
  pos.push(cx, -hh, cz); uvs.push(cx * uvScale, cz * uvScale);
  for (let i = 0; i < n; i++) { pos.push(innerPts[i][0], -hh, innerPts[i][1]); uvs.push(innerPts[i][0] * uvScale, innerPts[i][1] * uvScale); }
  for (let i = 0; i < n; i++) idx.push(botC, botC + 1 + i, botC + 1 + ((i + 1) % n));

  const positions = new Float32Array(pos);
  const indices = new Uint16Array(idx);
  return { positions, normals: computeNormals(positions, indices), uvs: new Float32Array(uvs), indices };
}

function createCylinder(rTop, rBot, h, segs = 28) {
  const pos = [];
  const uvs = [];
  const idx = [];
  const hh = h / 2;

  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const c = Math.cos(th), s = Math.sin(th);
    pos.push(rTop * c, hh, rTop * s); uvs.push(i / segs, 1);
    pos.push(rBot * c, -hh, rBot * s); uvs.push(i / segs, 0);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }

  const topC = pos.length / 3;
  pos.push(0, hh, 0); uvs.push(0.5, 0.5);
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pos.push(rTop * Math.cos(th), hh, rTop * Math.sin(th));
    uvs.push(0.5 + Math.cos(th) * 0.5, 0.5 + Math.sin(th) * 0.5);
  }
  for (let i = 0; i < segs; i++) idx.push(topC, topC + i + 2, topC + i + 1);

  const botC = pos.length / 3;
  pos.push(0, -hh, 0); uvs.push(0.5, 0.5);
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pos.push(rBot * Math.cos(th), -hh, rBot * Math.sin(th));
    uvs.push(0.5 + Math.cos(th) * 0.5, 0.5 + Math.sin(th) * 0.5);
  }
  for (let i = 0; i < segs; i++) idx.push(botC, botC + i + 1, botC + i + 2);

  const positions = new Float32Array(pos);
  const indices = new Uint16Array(idx);
  return { positions, normals: computeNormals(positions, indices), uvs: new Float32Array(uvs), indices };
}

function createRingWall(innerR, outerR, h, segs = 32) {
  const pos = [];
  const uvs = [];
  const idx = [];
  const hh = h / 2;

  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const c = Math.cos(th), s = Math.sin(th);
    pos.push(outerR * c, hh, outerR * s); uvs.push(i / segs, 1);
    pos.push(outerR * c, -hh, outerR * s); uvs.push(i / segs, 0);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }

  const inStart = pos.length / 3;
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const c = Math.cos(th), s = Math.sin(th);
    pos.push(innerR * c, hh, innerR * s); uvs.push(i / segs, 1);
    pos.push(innerR * c, -hh, innerR * s); uvs.push(i / segs, 0);
  }
  for (let i = 0; i < segs; i++) {
    const a = inStart + i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }

  for (const y of [hh, -hh]) {
    const rStart = pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const c = Math.cos(th), s = Math.sin(th);
      pos.push(outerR * c, y, outerR * s); uvs.push(i / segs, 1);
      pos.push(innerR * c, y, innerR * s); uvs.push(i / segs, 0);
    }
    for (let i = 0; i < segs; i++) {
      const a = rStart + i * 2;
      if (y > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const positions = new Float32Array(pos);
  const indices = new Uint16Array(idx);
  return { positions, normals: computeNormals(positions, indices), uvs: new Float32Array(uvs), indices };
}

function createScimitarBlade(radius, maxChord) {
  const stations = 20;
  const ringPts = 8;
  const pos = [];
  const uvs = [];
  const idx = [];

  for (let s = 0; s <= stations; s++) {
    const t = s / stations;
    const r = 0.006 + t * (radius - 0.006);
    const chord =
      maxChord *
      (0.38 + 0.78 * Math.sin(Math.pow(t, 0.6) * Math.PI * 0.92)) *
      (1 - 0.42 * Math.pow(t, 3));
    const thick = chord * (0.15 * (1 - 0.6 * t));
    const sweepZ = Math.sin(t * Math.PI) * maxChord * 0.34 - t * maxChord * 0.14;
    const pitch = ((30 * (1 - t) + 8 * t) * Math.PI) / 180;

    const raw = [
      [0.5 * chord, 0],
      [0.18 * chord, 0.56 * thick],
      [-0.18 * chord, 0.44 * thick],
      [-0.5 * chord, 0.05 * thick],
      [-0.18 * chord, -0.22 * thick],
      [0.18 * chord, -0.30 * thick],
      [0.42 * chord, -0.18 * thick],
      [0.5 * chord, 0],
    ];
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    for (let k = 0; k < ringPts; k++) {
      const lz = raw[k][0], ly = raw[k][1];
      pos.push(r, lz * sp + ly * cp, lz * cp - ly * sp + sweepZ);
      uvs.push(t * 2, k / (ringPts - 1));
    }
  }

  for (let s = 0; s < stations; s++) {
    for (let k = 0; k < ringPts - 1; k++) {
      const a = s * ringPts + k, b = a + 1, c = (s + 1) * ringPts + k, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  const positions = new Float32Array(pos);
  const indices = new Uint16Array(idx);
  return { positions, normals: computeNormals(positions, indices), uvs: new Float32Array(uvs), indices };
}

function createDome(radius, segs = 24, rings = 10) {
  const pos = [];
  const uvs = [];
  const idx = [];
  for (let r = 0; r <= rings; r++) {
    const phi = (r / rings) * (Math.PI / 2);
    const y = Math.sin(phi) * radius * 0.45;
    const rad = Math.cos(phi) * radius;
    for (let s = 0; s <= segs; s++) {
      const th = (s / segs) * Math.PI * 2;
      pos.push(rad * Math.cos(th), y, rad * Math.sin(th));
      uvs.push(s / segs, r / rings);
    }
  }
  const stride = segs + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s, b = a + 1, c = (r + 1) * stride + s, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const positions = new Float32Array(pos);
  const indices = new Uint16Array(idx);
  return { positions, normals: computeNormals(positions, indices), uvs: new Float32Array(uvs), indices };
}

function quatY(r) { return [0, Math.sin(r / 2), 0, Math.cos(r / 2)]; }
function quatX(r) { return [Math.sin(r / 2), 0, 0, Math.cos(r / 2)]; }
function quatZ(r) { return [0, 0, Math.sin(r / 2), Math.cos(r / 2)]; }

async function buildHeroShowpiece() {
  const doc = new Document();
  const buf = doc.createBuffer();

  const tCarbonAlb = doc.createTexture("c_alb").setImage(readTex("carbon-albedo.png")).setMimeType("image/png");
  const tCarbonNorm = doc.createTexture("c_nrm").setImage(readTex("carbon-normal.png")).setMimeType("image/png");
  const tCarbonRough = doc.createTexture("c_rgh").setImage(readTex("carbon-roughness.png")).setMimeType("image/png");
  const tAluRough = doc.createTexture("a_rgh").setImage(readTex("alu-roughness.png")).setMimeType("image/png");
  const tCopperNorm = doc.createTexture("cu_nrm").setImage(readTex("copper-normal.png")).setMimeType("image/png");
  const tPcbAlb = doc.createTexture("pcb_alb").setImage(readTex("pcb-albedo.png")).setMimeType("image/png");

  const m = {
    carbon: doc.createMaterial("Carbon3K").setBaseColorTexture(tCarbonAlb).setNormalTexture(tCarbonNorm).setNormalScale(0.95).setMetallicRoughnessTexture(tCarbonRough).setMetallicFactor(0.18).setRoughnessFactor(0.68),
    canopyShell: doc.createMaterial("AeroGraphite").setBaseColorFactor([0.045, 0.055, 0.075, 1]).setNormalTexture(tCarbonNorm).setNormalScale(0.45).setMetallicRoughnessTexture(tCarbonRough).setMetallicFactor(0.32).setRoughnessFactor(0.44),
    titanium: doc.createMaterial("TitaniumTrim").setBaseColorFactor([0.52, 0.56, 0.62, 1]).setMetallicRoughnessTexture(tAluRough).setMetallicFactor(0.92).setRoughnessFactor(0.32),
    gunmetal: doc.createMaterial("CNC_Gunmetal").setBaseColorFactor([0.14, 0.17, 0.21, 1]).setMetallicRoughnessTexture(tAluRough).setMetallicFactor(0.88).setRoughnessFactor(0.38),
    amber: doc.createMaterial("AnodizedAmber").setBaseColorFactor([0.96, 0.62, 0.04, 1]).setMetallicRoughnessTexture(tAluRough).setMetallicFactor(0.88).setRoughnessFactor(0.26),
    cyan: doc.createMaterial("TelemetryCyan").setBaseColorFactor([0.04, 0.65, 0.94, 1]).setMetallicRoughnessTexture(tAluRough).setMetallicFactor(0.85).setRoughnessFactor(0.28),
    copper: doc.createMaterial("CopperWindings").setBaseColorFactor([0.85, 0.44, 0.16, 1]).setNormalTexture(tCopperNorm).setNormalScale(0.95).setMetallicFactor(0.95).setRoughnessFactor(0.24),
    pcb: doc.createMaterial("FlightPCB").setBaseColorTexture(tPcbAlb).setMetallicFactor(0.28).setRoughnessFactor(0.45),
    rubber: doc.createMaterial("MatteElastomer").setBaseColorFactor([0.05, 0.06, 0.08, 1]).setMetallicFactor(0.05).setRoughnessFactor(0.82),
    lens: doc.createMaterial("MultiCoatOptics").setBaseColorFactor([0.04, 0.42, 0.62, 1]).setMetallicFactor(0.32).setRoughnessFactor(0.04),
    ledRed: doc.createMaterial("NavRed").setBaseColorFactor([1, 0.15, 0.15, 1]).setEmissiveFactor([1, 0.12, 0.12]),
    ledGreen: doc.createMaterial("NavGreen").setBaseColorFactor([0.1, 0.95, 0.45, 1]).setEmissiveFactor([0.08, 0.9, 0.35]),
    ledCyan: doc.createMaterial("TelemetryCyanLED").setBaseColorFactor([0.1, 0.8, 1, 1]).setEmissiveFactor([0.05, 0.72, 1]),
    blurDisc: doc.createMaterial("RotorBlur").setBaseColorFactor([0.55, 0.85, 0.98, 0.11]).setAlphaMode("BLEND").setDoubleSided(true).setRoughnessFactor(0.2),
  };

  function makeMesh(name, geom, mat) {
    const prim = doc.createPrimitive()
      .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(geom.positions).setBuffer(buf))
      .setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(geom.normals).setBuffer(buf))
      .setAttribute("TEXCOORD_0", doc.createAccessor().setType("VEC2").setArray(geom.uvs).setBuffer(buf))
      .setIndices(doc.createAccessor().setType("SCALAR").setArray(geom.indices).setBuffer(buf))
      .setMaterial(mat);
    return doc.createMesh(name).addPrimitive(prim);
  }

  const root = doc.createNode("HeroShowpieceRoot");
  doc.createScene().addChild(root);

  // =========================================================================
  // LAYER 1: Lower Monocoque Carbon Spine & Swept Landing Skids (layer_chassis)
  // =========================================================================
  const layerChassis = doc.createNode("layer_chassis");
  root.addChild(layerChassis);

  const bellyGeom = createLoftedShell([
    { z: -0.115, yCenter: 0.012, rx: 0.018, ryTop: 0.008, ryBot: 0.006 },
    { z: -0.06,  yCenter: 0.010, rx: 0.032, ryTop: 0.010, ryBot: 0.010 },
    { z: 0.0,    yCenter: 0.010, rx: 0.036, ryTop: 0.010, ryBot: 0.012 },
    { z: 0.065,  yCenter: 0.011, rx: 0.030, ryTop: 0.010, ryBot: 0.009 },
    { z: 0.11,   yCenter: 0.014, rx: 0.016, ryTop: 0.007, ryBot: 0.006 },
  ], 24, 14);
  layerChassis.addChild(doc.createNode("chassis_belly").setMesh(makeMesh("ChassisBelly", bellyGeom, m.carbon)));

  // Swept landing skids
  const layerSkids = doc.createNode("layer_skids");
  root.addChild(layerSkids);
  const strutMesh = makeMesh("SkidStrut", createCylinder(0.0026, 0.0022, 0.056, 14), m.carbon);
  const skidRailMesh = makeMesh("SkidRail", createCylinder(0.0032, 0.0032, 0.165, 16), m.carbon);
  const footMesh = makeMesh("SkidFoot", createCylinder(0.0044, 0.0044, 0.012, 14), m.rubber);

  for (const sx of [-1, 1]) {
    layerSkids.addChild(doc.createNode("skid_strut_f").setMesh(strutMesh).setTranslation([sx * 0.044, -0.018, 0.055]).setRotation(quatZ(sx * -0.35)));
    layerSkids.addChild(doc.createNode("skid_strut_r").setMesh(strutMesh).setTranslation([sx * 0.044, -0.018, -0.055]).setRotation(quatZ(sx * -0.35)));
    layerSkids.addChild(doc.createNode("skid_rail").setMesh(skidRailMesh).setTranslation([sx * 0.054, -0.043, 0]).setRotation(quatX(Math.PI / 2)));
    layerSkids.addChild(doc.createNode("skid_foot_f").setMesh(footMesh).setTranslation([sx * 0.054, -0.043, 0.08]).setRotation(quatX(Math.PI / 2)));
    layerSkids.addChild(doc.createNode("skid_foot_r").setMesh(footMesh).setTranslation([sx * 0.054, -0.043, -0.08]).setRotation(quatX(Math.PI / 2)));
  }

  // =========================================================================
  // LAYER 2: 4 Tapered Swept Carbon Arms + Arm-Tip Nav Strobes (layer_arms)
  // =========================================================================
  const layerArms = doc.createNode("layer_arms");
  root.addChild(layerArms);

  const motorCoords = [
    [-0.128, 0.022, 0.116],  // Front-Left (Port -> Red LED)
    [0.128, 0.022, 0.116],   // Front-Right (Starboard -> Green LED)
    [-0.128, 0.022, -0.116], // Rear-Left
    [0.128, 0.022, -0.116],  // Rear-Right
  ];

  const armRootOffset = [
    [-0.024, 0.012, 0.028],
    [0.024, 0.012, 0.028],
    [-0.024, 0.012, -0.028],
    [0.024, 0.012, -0.028],
  ];

  const mPodMesh = makeMesh("ArmMotorPod", createCylinder(0.018, 0.020, 0.007, 24), m.gunmetal);
  const mTrimMesh = makeMesh("ArmPodTrim", createRingWall(0.016, 0.0205, 0.004, 24), m.titanium);
  const ledMeshRed = makeMesh("NavLedR", createChamferBox(0.009, 0.004, 0.004, 0.0008), m.ledRed);
  const ledMeshGreen = makeMesh("NavLedG", createChamferBox(0.009, 0.004, 0.004, 0.0008), m.ledGreen);

  motorCoords.forEach(([mx, my, mz], i) => {
    const [rx, ry, rz] = armRootOffset[i];
    const dx = mx - rx, dz = mz - rz;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const armMesh = makeMesh(`ArmMesh_${i}`, createTaperedArm(len, 0.021, 0.015, 0.010, 0.0075), m.carbon);
    layerArms.addChild(
      doc.createNode(`hero_arm_${i + 1}`)
        .setMesh(armMesh)
        .setTranslation([rx, ry, rz])
        .setRotation(quatY(angle))
    );
    layerArms.addChild(doc.createNode(`arm_pod_${i + 1}`).setMesh(mPodMesh).setTranslation([mx, my - 0.002, mz]));
    layerArms.addChild(doc.createNode(`arm_trim_${i + 1}`).setMesh(mTrimMesh).setTranslation([mx, my - 0.001, mz]));

    // Port vs Starboard navigation LED pods
    const ledMesh = i % 2 === 0 ? ledMeshRed : ledMeshGreen;
    layerArms.addChild(doc.createNode(`arm_led_${i + 1}`).setMesh(ledMesh).setTranslation([mx, my - 0.006, mz]));
  });

  // =========================================================================
  // LAYER 3: Dual-Tier Flight Electronics Core (layer_stack)
  // =========================================================================
  const layerStack = doc.createNode("layer_stack");
  root.addChild(layerStack);

  const escPcb = makeMesh("HeroESC", createChamferBox(0.042, 0.003, 0.042, 0.002, 24), m.pcb);
  const fcPcb = makeMesh("HeroFC", createChamferBox(0.038, 0.0026, 0.038, 0.002, 24), m.pcb);
  const sink = makeMesh("HeroSink", createChamferBox(0.032, 0.004, 0.026, 0.001), m.amber);
  const fin = makeMesh("HeroFin", createChamferBox(0.030, 0.003, 0.0018, 0.0004), m.titanium);
  const mcu = makeMesh("HeroMCU", createChamferBox(0.011, 0.002, 0.011, 0.0004), m.rubber);
  const cap = makeMesh("HeroCap", createCylinder(0.0045, 0.0045, 0.014, 16), m.gunmetal);

  layerStack.addChild(doc.createNode("stack_esc").setMesh(escPcb).setTranslation([0, 0.018, 0]));
  layerStack.addChild(doc.createNode("stack_sink").setMesh(sink).setTranslation([0, 0.0215, 0]));
  for (let f = -2; f <= 2; f++) {
    layerStack.addChild(doc.createNode(`stack_fin_${f}`).setMesh(fin).setTranslation([0, 0.0245, f * 0.0045]));
  }
  layerStack.addChild(doc.createNode("stack_fc").setMesh(fcPcb).setTranslation([0, 0.029, 0]));
  layerStack.addChild(doc.createNode("stack_mcu").setMesh(mcu).setTranslation([0, 0.031, 0]));
  layerStack.addChild(doc.createNode("stack_cap").setMesh(cap).setTranslation([0, 0.021, -0.028]).setRotation(quatX(Math.PI / 2)));

  // =========================================================================
  // LAYER 4: Integrated Contoured Endurance Cell Module (layer_battery)
  // =========================================================================
  const layerBattery = doc.createNode("layer_battery");
  root.addChild(layerBattery);

  const batShell = createLoftedShell([
    { z: -0.055, yCenter: 0.036, rx: 0.019, ryTop: 0.009, ryBot: 0.007 },
    { z: -0.02,  yCenter: 0.037, rx: 0.022, ryTop: 0.011, ryBot: 0.008 },
    { z: 0.03,   yCenter: 0.037, rx: 0.021, ryTop: 0.010, ryBot: 0.008 },
    { z: 0.052,  yCenter: 0.036, rx: 0.016, ryTop: 0.007, ryBot: 0.006 },
  ], 18, 12);
  layerBattery.addChild(doc.createNode("bat_core").setMesh(makeMesh("BatShell", batShell, m.gunmetal)));
  const batBand = makeMesh("BatBand", createChamferBox(0.045, 0.004, 0.028, 0.001), m.cyan);
  const batLed = makeMesh("BatLed", createChamferBox(0.014, 0.002, 0.003, 0.0005), m.ledCyan);
  layerBattery.addChild(doc.createNode("bat_band").setMesh(batBand).setTranslation([0, 0.046, -0.01]));
  layerBattery.addChild(doc.createNode("bat_led").setMesh(batLed).setTranslation([0, 0.0485, -0.01]));

  // =========================================================================
  // LAYER 5: Sculpted Aerodynamic Carbon Top Canopy + Twin Antennas (layer_canopy)
  // =========================================================================
  const layerCanopy = doc.createNode("layer_canopy");
  root.addChild(layerCanopy);

  const canopyGeom = createLoftedShell([
    { z: -0.105, yCenter: 0.044, rx: 0.014, ryTop: 0.008, ryBot: 0.003 },
    { z: -0.055, yCenter: 0.048, rx: 0.031, ryTop: 0.016, ryBot: 0.004 },
    { z: 0.0,    yCenter: 0.050, rx: 0.035, ryTop: 0.018, ryBot: 0.004 },
    { z: 0.055,  yCenter: 0.047, rx: 0.030, ryTop: 0.015, ryBot: 0.004 },
    { z: 0.098,  yCenter: 0.040, rx: 0.018, ryTop: 0.009, ryBot: 0.004 },
  ], 28, 14);
  layerCanopy.addChild(doc.createNode("canopy_shell").setMesh(makeMesh("CanopyShell", canopyGeom, m.canopyShell)));

  // Brushed Titanium Dorsal Spine Accent + Telemetry Light Strip
  const spineMesh = makeMesh("CanopySpine", createChamferBox(0.012, 0.004, 0.145, 0.0015), m.titanium);
  const lightStrip = makeMesh("CanopyLight", createChamferBox(0.004, 0.002, 0.085, 0.0005), m.ledCyan);
  layerCanopy.addChild(doc.createNode("canopy_spine").setMesh(spineMesh).setTranslation([0, 0.067, -0.004]));
  layerCanopy.addChild(doc.createNode("canopy_led").setMesh(lightStrip).setTranslation([0, 0.069, 0.005]));

  // Twin Rear Diversity Antennas
  const antMast = makeMesh("HeroAntMast", createCylinder(0.0018, 0.0022, 0.052, 12), m.rubber);
  const antTip = makeMesh("HeroAntTip", createCylinder(0.0055, 0.0035, 0.012, 16), m.amber);
  for (const ax of [-0.016, 0.016]) {
    layerCanopy.addChild(doc.createNode("ant_mast").setMesh(antMast).setTranslation([ax, 0.068, -0.095]).setRotation(quatX(-0.42)));
    layerCanopy.addChild(doc.createNode("ant_tip").setMesh(antTip).setTranslation([ax, 0.090, -0.116]).setRotation(quatX(-0.42)));
  }

  // =========================================================================
  // LAYER 6: 3-Axis Cinema Gimbal & Multi-Element Optics Pod (layer_gimbal)
  // =========================================================================
  const layerGimbal = doc.createNode("layer_gimbal");
  root.addChild(layerGimbal);

  const gPlate = makeMesh("GimbalPlate", createChamferBox(0.038, 0.004, 0.036, 0.0015), m.titanium);
  const gMotor = makeMesh("GimbalMotor", createCylinder(0.011, 0.011, 0.007, 20), m.gunmetal);
  const gArm = makeMesh("GimbalArm", createChamferBox(0.0045, 0.026, 0.009, 0.001), m.titanium);
  const camBody = makeMesh("GimbalCamBody", createChamferBox(0.028, 0.024, 0.026, 0.003), m.gunmetal);
  const lensBarrel = makeMesh("GimbalLensBarrel", createCylinder(0.011, 0.012, 0.016, 28), m.titanium);
  const lensKnurl = makeMesh("GimbalFocusRing", createRingWall(0.0105, 0.0125, 0.005, 28), m.amber);
  const lensHood = makeMesh("GimbalHood", createRingWall(0.0095, 0.0118, 0.007, 28), m.rubber);
  const lensGlass = makeMesh("GimbalGlass", createDome(0.0095, 24, 10), m.lens);

  layerGimbal.addChild(doc.createNode("g_plate").setMesh(gPlate).setTranslation([0, 0.016, 0.114]));
  layerGimbal.addChild(doc.createNode("g_yaw_mot").setMesh(gMotor).setTranslation([0, 0.009, 0.114]));
  layerGimbal.addChild(doc.createNode("g_arm").setMesh(gArm).setTranslation([-0.018, -0.004, 0.114]));
  layerGimbal.addChild(doc.createNode("g_pitch_mot").setMesh(gMotor).setTranslation([-0.021, -0.012, 0.114]).setRotation(quatZ(Math.PI / 2)));
  layerGimbal.addChild(doc.createNode("g_cam_body").setMesh(camBody).setTranslation([0, -0.012, 0.114]));
  layerGimbal.addChild(doc.createNode("g_barrel").setMesh(lensBarrel).setTranslation([0, -0.012, 0.130]).setRotation(quatX(Math.PI / 2)));
  layerGimbal.addChild(doc.createNode("g_ring").setMesh(lensKnurl).setTranslation([0, -0.012, 0.131]).setRotation(quatX(Math.PI / 2)));
  layerGimbal.addChild(doc.createNode("g_hood").setMesh(lensHood).setTranslation([0, -0.012, 0.140]).setRotation(quatX(Math.PI / 2)));
  layerGimbal.addChild(doc.createNode("g_glass").setMesh(lensGlass).setTranslation([0, -0.012, 0.137]).setRotation(quatX(Math.PI / 2)));

  // =========================================================================
  // LAYER 7 & 8: 4x 12-Pole Copper Brushless Motors + Scimitar Rotors
  // =========================================================================
  const mBase = makeMesh("HeroMotBase", createCylinder(0.0155, 0.0165, 0.0036, 28), m.gunmetal);
  const mPole = makeMesh("HeroMotPole", createChamferBox(0.0036, 0.007, 0.0055, 0.0005), m.copper);
  const mBell = makeMesh("HeroMotBell", createCylinder(0.0165, 0.0162, 0.0085, 28), m.gunmetal);
  const mBellRing = makeMesh("HeroMotBellRing", createRingWall(0.0155, 0.0168, 0.0025, 28), m.amber);
  const mBellCap = makeMesh("HeroMotCap", createCylinder(0.0135, 0.0165, 0.003, 28), m.titanium);
  const mRib = makeMesh("HeroMotRib", createChamferBox(0.0022, 0.008, 0.0028, 0.0004), m.titanium);
  const mShaft = makeMesh("HeroMotShaft", createCylinder(0.0024, 0.0024, 0.009, 16), m.titanium);
  const mSpinner = makeMesh("HeroMotSpinner", createCylinder(0.0012, 0.0052, 0.007, 18), m.amber);

  const propHub = makeMesh("HeroPropHub", createCylinder(0.0082, 0.0092, 0.0065, 20), m.gunmetal);
  const propBlade = makeMesh("HeroPropBlade", createScimitarBlade(0.076, 0.018), m.carbon);
  const propDisc = makeMesh("HeroRotorBlur", createCylinder(0.077, 0.077, 0.0008, 40), m.blurDisc);

  motorCoords.forEach(([mx, my, mz], i) => {
    // Motor Node (explodes outward + up along arm axis)
    const mNode = doc.createNode(`hero_motor_${i + 1}`).setTranslation([mx, my + 0.002, mz]);
    root.addChild(mNode);

    mNode.addChild(doc.createNode("mb").setMesh(mBase).setTranslation([0, 0.0018, 0]));
    for (let p = 0; p < 12; p++) {
      const a = (p / 12) * Math.PI * 2;
      mNode.addChild(
        doc.createNode(`mp_${p}`)
          .setMesh(mPole)
          .setTranslation([Math.cos(a) * 0.0108, 0.0068, Math.sin(a) * 0.0108])
          .setRotation(quatY(-a))
      );
    }
    mNode.addChild(doc.createNode("mbell").setMesh(mBell).setTranslation([0, 0.0125, 0]));
    mNode.addChild(doc.createNode("mring").setMesh(mBellRing).setTranslation([0, 0.0095, 0]));
    mNode.addChild(doc.createNode("mcap").setMesh(mBellCap).setTranslation([0, 0.0178, 0]));
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      mNode.addChild(
        doc.createNode(`mr_${r}`)
          .setMesh(mRib)
          .setTranslation([Math.cos(a) * 0.0158, 0.0125, Math.sin(a) * 0.0158])
          .setRotation(quatY(-a))
      );
    }
    mNode.addChild(doc.createNode("mshaft").setMesh(mShaft).setTranslation([0, 0.022, 0]));
    mNode.addChild(doc.createNode("mspin").setMesh(mSpinner).setTranslation([0, 0.0275, 0]));

    // Rotor Node (spins around Y and explodes upward)
    const rNode = doc.createNode(`hero_rotor_${i + 1}`).setTranslation([mx, my + 0.023, mz]);
    root.addChild(rNode);

    rNode.addChild(doc.createNode("rhub").setMesh(propHub).setTranslation([0, 0, 0]));
    for (let b = 0; b < 3; b++) {
      const a = (b / 3) * Math.PI * 2 + i * 0.55;
      rNode.addChild(doc.createNode(`rblade_${b}`).setMesh(propBlade).setRotation(quatY(a)));
    }
    rNode.addChild(doc.createNode(`rotor_blur_disc_${i + 1}`).setMesh(propDisc).setTranslation([0, 0.0005, 0]));
  });

  await io.write(path.join(MODELS_DIR, "hero-showpiece.glb"), doc);
  console.log("Generated public/models/hero-showpiece.glb cleanly.");
}

buildHeroShowpiece().catch((err) => {
  console.error(err);
  process.exit(1);
});
