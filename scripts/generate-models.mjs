import fs from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { getBounds } from "@gltf-transform/functions";

const MODELS_DIR = path.resolve(process.cwd(), "public", "models");
const OSS_DIR = path.resolve(MODELS_DIR, "oss");
const TEX_DIR = path.resolve(process.cwd(), "public", "textures");
const POSTERS_DIR = path.resolve(process.cwd(), "public", "posters");

fs.mkdirSync(MODELS_DIR, { recursive: true });
fs.mkdirSync(POSTERS_DIR, { recursive: true });

const io = new Document() ? new NodeIO().registerExtensions(ALL_EXTENSIONS) : null;

function readTex(name) {
  return fs.readFileSync(path.join(TEX_DIR, name));
}

const TEX_BUFFERS = {
  carbonAlbedo: readTex("carbon-albedo.png"),
  carbonNormal: readTex("carbon-normal.png"),
  carbonRough: readTex("carbon-roughness.png"),
  aluRough: readTex("alu-roughness.png"),
  copperNormal: readTex("copper-normal.png"),
  pcbAlbedo: readTex("pcb-albedo.png"),
};

// ============================================================================
// Geometry Primitives with UV Coordinates & Clean Outward Normals
// ============================================================================

function computeVertexNormals(positions, indices) {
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

// Chamfered / beveled box with crisp edge highlights & planar UVs
function createChamferBox(w, h, d, bevel = 0.0012, uvScale = 18) {
  const b = Math.min(bevel, w * 0.22, h * 0.25, d * 0.22);
  const hw = w / 2 - b;
  const hh = h / 2;
  const hd = d / 2 - b;

  // 8-point rounded-rectangle 2D profile in XZ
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

// Extrude a 2D XZ polygon with optional top/bottom chamfer bevel
function extrudeProfileXZ(pts, height, chamfer = 0.0008, uvScale = 18) {
  const n = pts.length;
  const pos = [];
  const uvs = [];
  const idx = [];
  const hh = height / 2;
  const c = Math.min(chamfer, height * 0.25);

  // Shrink slightly for top/bottom chamfered faces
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

  // Ring levels: 0=botInner, 1=botOuter, 2=topOuter, 3=topInner
  const rings = [
    { y: -hh, p: innerPts },
    { y: -hh + c, p: pts },
    { y: hh - c, p: pts },
    { y: hh, p: innerPts },
  ];

  // Side walls (rings 0->1, 1->2, 2->3)
  for (let r = 0; r < 3; r++) {
    const r0 = rings[r], r1 = rings[r + 1];
    for (let i = 0; i < n; i++) {
      const ni = (i + 1) % n;
      const base = pos.length / 3;
      const [x0, z0] = r0.p[i], [x1, z1] = r0.p[ni];
      const [x2, z2] = r1.p[ni], [x3, z3] = r1.p[i];
      pos.push(x0, r0.y, z0, x1, r0.y, z1, x2, r1.y, z2, x3, r1.y, z3);
      uvs.push(
        x0 * uvScale, z0 * uvScale,
        x1 * uvScale, z1 * uvScale,
        x2 * uvScale, z2 * uvScale,
        x3 * uvScale, z3 * uvScale
      );
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
  }

  // Top cap
  const topCenter = pos.length / 3;
  pos.push(cx, hh, cz);
  uvs.push(cx * uvScale, cz * uvScale);
  for (let i = 0; i < n; i++) {
    const [x, z] = innerPts[i];
    pos.push(x, hh, z);
    uvs.push(x * uvScale, z * uvScale);
  }
  for (let i = 0; i < n; i++) {
    const ni = (i + 1) % n;
    idx.push(topCenter, topCenter + 1 + ni, topCenter + 1 + i);
  }

  // Bottom cap
  const botCenter = pos.length / 3;
  pos.push(cx, -hh, cz);
  uvs.push(cx * uvScale, cz * uvScale);
  for (let i = 0; i < n; i++) {
    const [x, z] = innerPts[i];
    pos.push(x, -hh, z);
    uvs.push(x * uvScale, z * uvScale);
  }
  for (let i = 0; i < n; i++) {
    const ni = (i + 1) % n;
    idx.push(botCenter, botCenter + 1 + i, botCenter + 1 + ni);
  }

  const positions = new Float32Array(pos);
  const indices = new Uint16Array(idx);
  const normals = computeVertexNormals(positions, indices);
  return { positions, normals, uvs: new Float32Array(uvs), indices };
}

function createCylinder(rTop, rBot, h, segs = 24, uvScale = 20) {
  const pos = [];
  const uvs = [];
  const idx = [];
  const hh = h / 2;

  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const c = Math.cos(th), s = Math.sin(th);
    pos.push(rTop * c, hh, rTop * s);
    uvs.push(i / segs, 1);
    pos.push(rBot * c, -hh, rBot * s);
    uvs.push(i / segs, 0);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }

  const topC = pos.length / 3;
  pos.push(0, hh, 0);
  uvs.push(0.5, 0.5);
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const x = rTop * Math.cos(th), z = rTop * Math.sin(th);
    pos.push(x, hh, z);
    uvs.push(0.5 + x * uvScale, 0.5 + z * uvScale);
  }
  for (let i = 0; i < segs; i++) {
    idx.push(topC, topC + i + 2, topC + i + 1);
  }

  const botC = pos.length / 3;
  pos.push(0, -hh, 0);
  uvs.push(0.5, 0.5);
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const x = rBot * Math.cos(th), z = rBot * Math.sin(th);
    pos.push(x, -hh, z);
    uvs.push(0.5 + x * uvScale, 0.5 + z * uvScale);
  }
  for (let i = 0; i < segs; i++) {
    idx.push(botC, botC + i + 1, botC + i + 2);
  }

  const positions = new Float32Array(pos);
  const indices = new Uint16Array(idx);
  const normals = computeVertexNormals(positions, indices);
  return { positions, normals, uvs: new Float32Array(uvs), indices };
}

function createDuctRing(innerR, outerR, h, segs = 36) {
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

  // Top & bottom rims
  for (const y of [hh, -hh]) {
    const rimStart = pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const c = Math.cos(th), s = Math.sin(th);
      pos.push(outerR * c, y, outerR * s); uvs.push(i / segs, 1);
      pos.push(innerR * c, y, innerR * s); uvs.push(i / segs, 0);
    }
    for (let i = 0; i < segs; i++) {
      const a = rimStart + i * 2;
      if (y > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const positions = new Float32Array(pos);
  const indices = new Uint16Array(idx);
  const normals = computeVertexNormals(positions, indices);
  return { positions, normals, uvs: new Float32Array(uvs), indices };
}

// Lofted, cambered, twisted airfoil propeller blade along +X from root to tip
function createAirfoilBlade(radius, maxChord, twistRootDeg = 28, twistTipDeg = 10) {
  const stations = 14;
  const ringPts = 8; // airfoil cross-section perimeter
  const pos = [];
  const uvs = [];
  const idx = [];

  for (let s = 0; s <= stations; s++) {
    const t = s / stations; // 0 = root, 1 = tip
    const r = 0.0055 + t * (radius - 0.0055);
    // Scimitar/bullnose chord distribution
    const chord =
      maxChord *
      (0.45 + 0.72 * Math.sin(Math.pow(t, 0.65) * Math.PI * 0.92)) *
      (1 - 0.35 * Math.pow(t, 3));
    const thick = chord * (0.16 * (1 - 0.55 * t));
    const sweepZ = Math.sin(t * Math.PI) * maxChord * 0.25; // slight scimitar curve
    const pitch = ((twistRootDeg * (1 - t) + twistTipDeg * t) * Math.PI) / 180;

    // Cross-section points in YZ plane before pitch rotation
    const rawSection = [
      [0.5 * chord, 0],                   // leading edge
      [0.2 * chord, 0.55 * thick],        // upper front
      [-0.15 * chord, 0.45 * thick],      // upper mid
      [-0.5 * chord, 0.05 * thick],       // trailing edge
      [-0.15 * chord, -0.22 * thick],     // lower mid (cambered)
      [0.2 * chord, -0.3 * thick],        // lower front
      [0.42 * chord, -0.18 * thick],
      [0.5 * chord, 0],
    ];

    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    for (let k = 0; k < ringPts; k++) {
      const lz = rawSection[k][0];
      const ly = rawSection[k][1];
      const rz = lz * cp - ly * sp + sweepZ;
      const ry = lz * sp + ly * cp;
      pos.push(r, ry, rz);
      uvs.push(t, k / (ringPts - 1));
    }
  }

  for (let s = 0; s < stations; s++) {
    for (let k = 0; k < ringPts - 1; k++) {
      const a = s * ringPts + k;
      const b = a + 1;
      const c = (s + 1) * ringPts + k;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  const positions = new Float32Array(pos);
  const indices = new Uint16Array(idx);
  const normals = computeVertexNormals(positions, indices);
  return { positions, normals, uvs: new Float32Array(uvs), indices };
}

function createDome(radius, segs = 18, rings = 8) {
  const pos = [];
  const uvs = [];
  const idx = [];
  for (let r = 0; r <= rings; r++) {
    const phi = (r / rings) * (Math.PI / 2);
    const y = Math.sin(phi) * radius * 0.42;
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
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const positions = new Float32Array(pos);
  const indices = new Uint16Array(idx);
  const normals = computeVertexNormals(positions, indices);
  return { positions, normals, uvs: new Float32Array(uvs), indices };
}

// ============================================================================
// Document + Material Factory with Embedded PNG PBR Textures
// ============================================================================

function createStudioDoc() {
  const doc = new Document();
  const buf = doc.createBuffer();

  const tCarbonAlb = doc.createTexture("carbon_albedo").setImage(TEX_BUFFERS.carbonAlbedo).setMimeType("image/png");
  const tCarbonNorm = doc.createTexture("carbon_normal").setImage(TEX_BUFFERS.carbonNormal).setMimeType("image/png");
  const tCarbonRough = doc.createTexture("carbon_rough").setImage(TEX_BUFFERS.carbonRough).setMimeType("image/png");
  const tAluRough = doc.createTexture("alu_rough").setImage(TEX_BUFFERS.aluRough).setMimeType("image/png");
  const tCopperNorm = doc.createTexture("copper_normal").setImage(TEX_BUFFERS.copperNormal).setMimeType("image/png");
  const tPcbAlb = doc.createTexture("pcb_albedo").setImage(TEX_BUFFERS.pcbAlbedo).setMimeType("image/png");

  const mat = {
    carbon: doc
      .createMaterial("Carbon3K")
      .setBaseColorTexture(tCarbonAlb)
      .setNormalTexture(tCarbonNorm)
      .setNormalScale(0.75)
      .setMetallicRoughnessTexture(tCarbonRough)
      .setMetallicFactor(0.18)
      .setRoughnessFactor(0.72),

    alu: doc
      .createMaterial("CNC_Aluminum")
      .setBaseColorFactor([0.74, 0.78, 0.83, 1])
      .setMetallicRoughnessTexture(tAluRough)
      .setMetallicFactor(0.92)
      .setRoughnessFactor(0.42),

    titaniumDark: doc
      .createMaterial("Gunmetal_Titanium")
      .setBaseColorFactor([0.22, 0.25, 0.30, 1])
      .setMetallicRoughnessTexture(tAluRough)
      .setMetallicFactor(0.88)
      .setRoughnessFactor(0.45),

    amber: doc
      .createMaterial("Anodized_Amber")
      .setBaseColorFactor([0.96, 0.62, 0.04, 1])
      .setMetallicRoughnessTexture(tAluRough)
      .setMetallicFactor(0.85)
      .setRoughnessFactor(0.32),

    cyan: doc
      .createMaterial("Anodized_Cyan")
      .setBaseColorFactor([0.02, 0.56, 0.86, 1])
      .setMetallicRoughnessTexture(tAluRough)
      .setMetallicFactor(0.85)
      .setRoughnessFactor(0.32),

    copper: doc
      .createMaterial("Copper_Stator")
      .setBaseColorFactor([0.82, 0.42, 0.16, 1])
      .setNormalTexture(tCopperNorm)
      .setNormalScale(0.9)
      .setMetallicFactor(0.94)
      .setRoughnessFactor(0.28),

    pcb: doc
      .createMaterial("PCB_SolderMask")
      .setBaseColorTexture(tPcbAlb)
      .setMetallicFactor(0.25)
      .setRoughnessFactor(0.48),

    gold: doc
      .createMaterial("Gold_Pad")
      .setBaseColorFactor([0.92, 0.72, 0.18, 1])
      .setMetallicFactor(0.96)
      .setRoughnessFactor(0.2),

    polymer: doc
      .createMaterial("Matte_TPU")
      .setBaseColorFactor([0.07, 0.08, 0.11, 1])
      .setMetallicFactor(0.05)
      .setRoughnessFactor(0.78),

    propCyan: doc
      .createMaterial("Polycarb_SmokeCyan")
      .setBaseColorFactor([0.22, 0.76, 0.96, 0.78])
      .setAlphaMode("BLEND")
      .setDoubleSided(true)
      .setMetallicFactor(0.08)
      .setRoughnessFactor(0.16),

    propAmber: doc
      .createMaterial("Polycarb_Amber")
      .setBaseColorFactor([0.96, 0.64, 0.08, 0.82])
      .setAlphaMode("BLEND")
      .setDoubleSided(true)
      .setMetallicFactor(0.08)
      .setRoughnessFactor(0.16),

    propCarbon: doc
      .createMaterial("CarbonNylon_Prop")
      .setBaseColorTexture(tCarbonAlb)
      .setNormalTexture(tCarbonNorm)
      .setDoubleSided(true)
      .setMetallicFactor(0.15)
      .setRoughnessFactor(0.38),

    lensGlass: doc
      .createMaterial("Coated_Optics")
      .setBaseColorFactor([0.06, 0.34, 0.56, 1])
      .setMetallicFactor(0.25)
      .setRoughnessFactor(0.05),

    wireRed: doc
      .createMaterial("Silicone_Red")
      .setBaseColorFactor([0.78, 0.12, 0.12, 1])
      .setMetallicFactor(0.02)
      .setRoughnessFactor(0.65),

    xt60Yellow: doc
      .createMaterial("XT60_Nylon")
      .setBaseColorFactor([0.95, 0.76, 0.08, 1])
      .setMetallicFactor(0.05)
      .setRoughnessFactor(0.55),

    ledGreen: doc
      .createMaterial("Telemetry_LED")
      .setBaseColorFactor([0.06, 0.92, 0.56, 1])
      .setEmissiveFactor([0.04, 0.75, 0.42])
      .setRoughnessFactor(0.25),
  };

  function makeMesh(name, geom, material) {
    const prim = doc
      .createPrimitive()
      .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(geom.positions).setBuffer(buf))
      .setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(geom.normals).setBuffer(buf))
      .setAttribute("TEXCOORD_0", doc.createAccessor().setType("VEC2").setArray(geom.uvs).setBuffer(buf))
      .setIndices(doc.createAccessor().setType("SCALAR").setArray(geom.indices).setBuffer(buf))
      .setMaterial(material);
    return doc.createMesh(name).addPrimitive(prim);
  }

  return { doc, mat, makeMesh };
}

function quatY(rad) {
  return [0, Math.sin(rad / 2), 0, Math.cos(rad / 2)];
}
function quatX(rad) {
  return [Math.sin(rad / 2), 0, 0, Math.cos(rad / 2)];
}
function quatZ(rad) {
  return [0, 0, Math.sin(rad / 2), Math.cos(rad / 2)];
}

// ============================================================================
// Reusable High-Detail Subsystem Assemblers
// ============================================================================

function addMotorAssembly(doc, parent, makeMesh, mat, { radius, height, accent = "amber", pos = [0, 0, 0] }) {
  const accentMat = accent === "cyan" ? mat.cyan : mat.amber;
  const grp = doc.createNode("MotorAssembly").setTranslation(pos);
  parent.addChild(grp);

  // 4-ear machined base
  const baseMesh = makeMesh("M_Base", createCylinder(radius * 0.94, radius * 0.98, height * 0.18, 24), mat.titaniumDark);
  grp.addChild(doc.createNode("m_base").setMesh(baseMesh).setTranslation([0, height * 0.09, 0]));

  // Mounting ears
  const earMesh = makeMesh("M_Ear", createChamferBox(radius * 2.25, height * 0.14, radius * 0.38, 0.0006), mat.titaniumDark);
  grp.addChild(doc.createNode("m_ear1").setMesh(earMesh).setTranslation([0, height * 0.07, 0]).setRotation(quatY(Math.PI / 4)));
  grp.addChild(doc.createNode("m_ear2").setMesh(earMesh).setTranslation([0, height * 0.07, 0]).setRotation(quatY(-Math.PI / 4)));

  // 12 individual copper stator poles
  const poleMesh = makeMesh("M_Pole", createChamferBox(radius * 0.22, height * 0.34, radius * 0.35, 0.0005), mat.copper);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    grp.addChild(
      doc
        .createNode(`stator_pole_${i}`)
        .setMesh(poleMesh)
        .setTranslation([Math.cos(a) * radius * 0.65, height * 0.36, Math.sin(a) * radius * 0.65])
        .setRotation(quatY(-a))
    );
  }

  // Outer fluted rotor bell (upper & lower ring + cooling ribs)
  const bellRing = makeMesh("M_Bell", createCylinder(radius, radius * 0.98, height * 0.42, 24), accentMat);
  const bellTop = makeMesh("M_BellCap", createCylinder(radius * 0.85, radius, height * 0.12, 24), mat.titaniumDark);
  grp.addChild(doc.createNode("m_bell").setMesh(bellRing).setTranslation([0, height * 0.66, 0]));
  grp.addChild(doc.createNode("m_bell_cap").setMesh(bellTop).setTranslation([0, height * 0.90, 0]));

  // Cooling flutes around bell
  const ribMesh = makeMesh("M_Rib", createChamferBox(radius * 0.14, height * 0.38, radius * 0.18, 0.0004), mat.alu);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    grp.addChild(
      doc
        .createNode(`bell_rib_${i}`)
        .setMesh(ribMesh)
        .setTranslation([Math.cos(a) * radius * 0.95, height * 0.66, Math.sin(a) * radius * 0.95])
        .setRotation(quatY(-a))
    );
  }

  // Titanium shaft + M5 nylon locknut
  const shaft = makeMesh("M_Shaft", createCylinder(radius * 0.15, radius * 0.15, height * 0.52, 14), mat.alu);
  const nut = makeMesh("M_Locknut", createCylinder(radius * 0.24, radius * 0.28, height * 0.22, 6), accentMat);
  grp.addChild(doc.createNode("m_shaft").setMesh(shaft).setTranslation([0, height * 1.15, 0]));
  grp.addChild(doc.createNode("m_nut").setMesh(nut).setTranslation([0, height * 1.32, 0]));
  grp.addChild(doc.createNode("mount_prop").setTranslation([0, height * 1.04, 0]));
}

function addPropAssembly(doc, parent, makeMesh, mat, { radius, blades = 3, accent = "cyan", pos = [0, 0, 0], spinOffset = 0, nodeName = "PropAssembly" }) {
  const bladeMat = accent === "carbon" ? mat.propCarbon : accent === "amber" ? mat.propAmber : mat.propCyan;
  const grp = doc.createNode(nodeName).setTranslation(pos);
  parent.addChild(grp);

  const hub = makeMesh("P_Hub", createCylinder(0.0075, 0.0085, 0.007, 18), bladeMat);
  const collar = makeMesh("P_Collar", createCylinder(0.0045, 0.0055, 0.008, 12), mat.alu);
  grp.addChild(doc.createNode("p_hub").setMesh(hub).setTranslation([0, 0.0035, 0]));
  grp.addChild(doc.createNode("p_collar").setMesh(collar).setTranslation([0, 0.005, 0]));

  const chord = radius * (blades === 2 ? 0.24 : blades === 5 ? 0.21 : 0.23);
  const bladeMesh = makeMesh("P_AirfoilBlade", createAirfoilBlade(radius, chord, 28, 9), bladeMat);
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + spinOffset;
    grp.addChild(
      doc
        .createNode(`p_blade_${i}`)
        .setMesh(bladeMesh)
        .setTranslation([0, 0.0038, 0])
        .setRotation(quatY(a))
    );
  }
}

function addStackAssembly(doc, parent, makeMesh, mat, { size = 0.036, accent = "amber", pos = [0, 0, 0] }) {
  const accentMat = accent === "cyan" ? mat.cyan : mat.amber;
  const grp = doc.createNode("StackAssembly").setTranslation(pos);
  parent.addChild(grp);

  // ESC bottom PCB + gold solder pads + MOSFETs + CNC heatsink
  const escPcb = makeMesh("S_ESC", createChamferBox(size, 0.0026, size, 0.001, 28), mat.pcb);
  const heatsink = makeMesh("S_Heatsink", createChamferBox(size * 0.72, 0.003, size * 0.56, 0.0006), accentMat);
  const fin = makeMesh("S_Fin", createChamferBox(size * 0.68, 0.0025, 0.0016, 0.0003), mat.alu);
  const fet = makeMesh("S_Mosfet", createChamferBox(0.0045, 0.0018, 0.0045, 0.0003), mat.polymer);

  grp.addChild(doc.createNode("esc_pcb").setMesh(escPcb).setTranslation([0, 0.002, 0]));
  grp.addChild(doc.createNode("esc_sink").setMesh(heatsink).setTranslation([0, 0.0048, 0]));

  for (let i = -2; i <= 2; i++) {
    grp.addChild(doc.createNode(`fin_${i}`).setMesh(fin).setTranslation([0, 0.0068, i * (size * 0.09)]));
  }
  for (const sx of [-1, 1]) {
    for (let j = -1; j <= 1; j++) {
      grp.addChild(doc.createNode("fet").setMesh(fet).setTranslation([sx * size * 0.36, 0.0038, j * size * 0.2]));
    }
  }

  // 4 silicone grommets & brass standoffs
  const grommet = makeMesh("S_Grommet", createCylinder(0.0028, 0.0028, 0.011, 12), mat.polymer);
  const sOff = size * 0.41;
  for (const [gx, gz] of [[-sOff, sOff], [sOff, sOff], [-sOff, -sOff], [sOff, -sOff]]) {
    grp.addChild(doc.createNode("grommet").setMesh(grommet).setTranslation([gx, 0.0065, gz]));
  }

  // FC top PCB + STM32 MCU + USB-C port
  const fcPcb = makeMesh("S_FC", createChamferBox(size * 0.94, 0.0024, size * 0.94, 0.001, 28), mat.pcb);
  const mcu = makeMesh("S_MCU", createChamferBox(size * 0.28, 0.0018, size * 0.28, 0.0003), mat.polymer);
  const usbc = makeMesh("S_USBC", createChamferBox(0.0085, 0.0032, 0.006, 0.0006), mat.alu);
  const cap = makeMesh("S_Cap", createCylinder(0.0042, 0.0042, 0.013, 16), mat.titaniumDark);

  grp.addChild(doc.createNode("fc_pcb").setMesh(fcPcb).setTranslation([0, 0.0115, 0]));
  grp.addChild(doc.createNode("fc_mcu").setMesh(mcu).setTranslation([0, 0.0134, 0]));
  grp.addChild(doc.createNode("fc_usbc").setMesh(usbc).setTranslation([size * 0.44, 0.0138, 0]));
  grp.addChild(doc.createNode("esc_cap").setMesh(cap).setTranslation([0, 0.005, -size * 0.65]).setRotation(quatX(Math.PI / 2)));
}

function addCameraAssembly(doc, parent, makeMesh, mat, { width = 0.02, gimbal = false, pos = [0, 0, 0] }) {
  const grp = doc.createNode("CameraAssembly").setTranslation(pos);
  parent.addChild(grp);

  const body = makeMesh("C_Body", createChamferBox(width, width * 0.94, width * 0.92, 0.0015), mat.titaniumDark);
  const ring = makeMesh("C_Ring", createCylinder(width * 0.42, width * 0.44, width * 0.38, 22), mat.alu);
  const hood = makeMesh("C_Hood", createDuctRing(width * 0.34, width * 0.42, width * 0.26, 22), mat.polymer);
  const glass = makeMesh("C_Glass", createDome(width * 0.34, 20, 8), mat.lensGlass);

  grp.addChild(doc.createNode("c_body").setMesh(body).setTranslation([0, 0, 0]));
  grp.addChild(doc.createNode("c_ring").setMesh(ring).setTranslation([0, 0, width * 0.56]).setRotation(quatX(Math.PI / 2)));
  grp.addChild(doc.createNode("c_hood").setMesh(hood).setTranslation([0, 0, width * 0.78]).setRotation(quatX(Math.PI / 2)));
  grp.addChild(doc.createNode("c_glass").setMesh(glass).setTranslation([0, 0, width * 0.74]).setRotation(quatX(Math.PI / 2)));

  if (gimbal) {
    const yoke = makeMesh("C_Yoke", createChamferBox(width * 1.45, 0.004, width * 0.45, 0.001), mat.alu);
    const arm = makeMesh("C_GimbalArm", createChamferBox(0.004, width * 0.9, width * 0.35, 0.001), mat.titaniumDark);
    const gMotor = makeMesh("C_GimbalMotor", createCylinder(0.009, 0.009, 0.007, 18), mat.amber);
    grp.addChild(doc.createNode("c_yoke").setMesh(yoke).setTranslation([0, width * 0.72, -width * 0.1]));
    grp.addChild(doc.createNode("c_arm_l").setMesh(arm).setTranslation([-width * 0.65, width * 0.32, 0]));
    grp.addChild(doc.createNode("c_gmot").setMesh(gMotor).setTranslation([-width * 0.74, 0, 0]).setRotation(quatZ(Math.PI / 2)));
  }
}

function addVtxAssembly(doc, parent, makeMesh, mat, { digital = true, pos = [0, 0, 0] }) {
  const accentMat = digital ? mat.cyan : mat.amber;
  const grp = doc.createNode("VtxAssembly").setTranslation(pos);
  parent.addChild(grp);

  const shell = makeMesh("V_Shell", createChamferBox(0.032, 0.008, 0.034, 0.001), mat.titaniumDark);
  const topPlate = makeMesh("V_Top", createChamferBox(0.028, 0.003, 0.028, 0.0005), accentMat);
  const led = makeMesh("V_LED", createChamferBox(0.004, 0.002, 0.004, 0.0002), mat.ledGreen);
  const mast = makeMesh("V_Mast", createCylinder(0.002, 0.0024, 0.056, 12), mat.polymer);
  const tip = makeMesh("V_Lollipop", createCylinder(0.0072, 0.0045, 0.014, 18), accentMat);
  const cap = makeMesh("V_Cap", createDome(0.0072, 16, 6), accentMat);

  grp.addChild(doc.createNode("v_shell").setMesh(shell).setTranslation([0, 0.004, 0]));
  grp.addChild(doc.createNode("v_top").setMesh(topPlate).setTranslation([0, 0.009, 0]));
  grp.addChild(doc.createNode("v_led").setMesh(led).setTranslation([0.009, 0.0108, 0.009]));
  grp.addChild(doc.createNode("v_mast").setMesh(mast).setTranslation([0, 0.033, -0.022]).setRotation(quatX(-0.35)));
  grp.addChild(doc.createNode("v_tip").setMesh(tip).setTranslation([0, 0.06, -0.042]).setRotation(quatX(-0.35)));
  grp.addChild(doc.createNode("v_cap").setMesh(cap).setTranslation([0, 0.066, -0.046]).setRotation(quatX(-0.35)));
}

function addBatteryAssembly(doc, parent, makeMesh, mat, { len = 0.075, w = 0.036, h = 0.034, accent = "amber", cylindrical = false, pos = [0, 0, 0] }) {
  const accentMat = accent === "cyan" ? mat.cyan : mat.amber;
  const grp = doc.createNode("BatteryAssembly").setTranslation(pos);
  parent.addChild(grp);

  if (cylindrical) {
    // 6S 21700 Li-Ion cell pack (2x3 cylindrical cells wrapped in heat-shrink)
    const cellR = 0.0105;
    const cellMesh = makeMesh("B_21700Cell", createCylinder(cellR, cellR, len, 20), accentMat);
    const collar = makeMesh("B_21700Wrap", createChamferBox(w * 1.02, h * 0.65, len * 0.42, 0.002), mat.polymer);
    for (const cy of [cellR, cellR * 3]) {
      for (const cx of [-cellR * 1.05, 0, cellR * 1.05]) {
        grp.addChild(
          doc
            .createNode("cell_21700")
            .setMesh(cellMesh)
            .setTranslation([cx, cy, 0])
            .setRotation(quatX(Math.PI / 2))
        );
      }
    }
    grp.addChild(doc.createNode("b_wrap").setMesh(collar).setTranslation([0, h * 0.5, 0]));
  } else {
    const pack = makeMesh("B_Cells", createChamferBox(w, h, len, 0.0035, 16), mat.carbon);
    const label = makeMesh("B_Band", createChamferBox(w + 0.0012, h * 0.42, len * 0.52, 0.0015), accentMat);
    const strap = makeMesh("B_Strap", createChamferBox(w + 0.004, h + 0.005, 0.015, 0.001), mat.polymer);
    grp.addChild(doc.createNode("b_pack").setMesh(pack).setTranslation([0, h / 2, 0]));
    grp.addChild(doc.createNode("b_band").setMesh(label).setTranslation([0, h / 2, 0]));
    grp.addChild(doc.createNode("b_strap").setMesh(strap).setTranslation([0, h / 2, 0]));
  }

  const xt60 = makeMesh("B_XT60", createChamferBox(0.015, 0.0085, 0.016, 0.001), mat.xt60Yellow);
  const wirePos = makeMesh("B_WireRed", createCylinder(0.0022, 0.0022, 0.024, 10), mat.wireRed);
  const wireNeg = makeMesh("B_WireBlk", createCylinder(0.0022, 0.0022, 0.024, 10), mat.polymer);

  grp.addChild(doc.createNode("b_xt60").setMesh(xt60).setTranslation([0, h * 0.42, -len * 0.65]));
  grp.addChild(doc.createNode("b_wred").setMesh(wirePos).setTranslation([0.0035, h * 0.42, -len * 0.54]).setRotation(quatX(Math.PI / 2)));
  grp.addChild(doc.createNode("b_wblk").setMesh(wireNeg).setTranslation([-0.0035, h * 0.42, -len * 0.54]).setRotation(quatX(Math.PI / 2)));
}

function addSculptedFrame(doc, root, makeMesh, mat, {
  armSpanX,
  armSpanZ,
  armWidth,
  topLen,
  topWidth,
  height,
  ducted = false,
  racingPod = false,
  accent = "amber",
}) {
  const accentMat = accent === "cyan" ? mat.cyan : mat.amber;

  // Chamfered carbon bottom plate & top deck
  const botPlate = makeMesh("F_BottomPlate", createChamferBox(topWidth * 1.24, 0.0035, topLen * 1.14, 0.004, 18), mat.carbon);
  const topPlate = makeMesh("F_TopPlate", createChamferBox(topWidth, 0.0028, topLen, 0.004, 18), mat.carbon);
  const gripPad = makeMesh("F_GripPad", createChamferBox(topWidth * 0.8, 0.0018, topLen * 0.55, 0.002), mat.polymer);

  root.addChild(doc.createNode("bottom_plate").setMesh(botPlate).setTranslation([0, 0, 0]));
  root.addChild(doc.createNode("top_plate").setMesh(topPlate).setTranslation([0, height, 0]));
  root.addChild(doc.createNode("battery_grip").setMesh(gripPad).setTranslation([0, height + 0.002, -0.004]));

  // Knurled hex standoffs + top bolts
  const standoff = makeMesh("F_Standoff", createCylinder(0.0032, 0.0032, height, 6), accentMat);
  const bolt = makeMesh("F_Bolt", createCylinder(0.0024, 0.0024, 0.002, 6), mat.alu);
  const sx = topWidth * 0.40, sz = topLen * 0.40;
  for (const [x, z] of [[-sx, sz], [sx, sz], [-sx, -sz], [sx, -sz], [-sx, 0], [sx, 0]]) {
    root.addChild(doc.createNode("standoff").setMesh(standoff).setTranslation([x, height / 2, z]));
    root.addChild(doc.createNode("bolt").setMesh(bolt).setTranslation([x, height + 0.002, z]));
  }

  const mCoords = [
    [-armSpanX, 0.0025, armSpanZ],
    [armSpanX, 0.0025, armSpanZ],
    [-armSpanX, 0.0025, -armSpanZ],
    [armSpanX, 0.0025, -armSpanZ],
  ];

  mCoords.forEach(([mx, my, mz], i) => {
    const len = Math.hypot(mx, mz);
    const angle = Math.atan2(mx, mz);
    const armMesh = makeMesh(`F_Arm_${i + 1}`, createChamferBox(armWidth, 0.005, len, 0.0015, 22), mat.carbon);
    const padMesh = makeMesh(`F_MotorPad_${i + 1}`, createCylinder(armWidth * 0.85, armWidth * 0.9, 0.0052, 20), mat.carbon);
    const bumperMesh = makeMesh(`F_Bumper_${i + 1}`, createDuctRing(armWidth * 0.72, armWidth * 0.96, 0.006, 20), accentMat);

    root.addChild(
      doc.createNode(`arm_${i + 1}`).setMesh(armMesh).setTranslation([mx / 2, my, mz / 2]).setRotation(quatY(angle))
    );
    root.addChild(doc.createNode(`motor_pad_${i + 1}`).setMesh(padMesh).setTranslation([mx, my, mz]));
    root.addChild(doc.createNode(`pad_ring_${i + 1}`).setMesh(bumperMesh).setTranslation([mx, my, mz]));

    if (ducted) {
      const duct = makeMesh(`F_Duct_${i + 1}`, createDuctRing(armSpanX * 0.58, armSpanX * 0.65, 0.025, 36), mat.polymer);
      const ductTrim = makeMesh(`F_DuctTrim_${i + 1}`, createDuctRing(armSpanX * 0.64, armSpanX * 0.67, 0.005, 36), accentMat);
      root.addChild(doc.createNode(`duct_${i + 1}`).setMesh(duct).setTranslation([mx, 0.015, mz]));
      root.addChild(doc.createNode(`duct_trim_${i + 1}`).setMesh(ductTrim).setTranslation([mx, 0.026, mz]));
    }

    root.addChild(doc.createNode(`mount_motor_${i + 1}`).setTranslation([mx, my + 0.003, mz]));
  });

  // CNC 7075 camera cage side plates
  const camSide = makeMesh("F_CamCage", createChamferBox(0.0032, height * 0.95, 0.026, 0.0008), accentMat);
  root.addChild(doc.createNode("cam_plate_l").setMesh(camSide).setTranslation([-0.013, height * 0.5, topLen * 0.46]));
  root.addChild(doc.createNode("cam_plate_r").setMesh(camSide).setTranslation([0.013, height * 0.5, topLen * 0.46]));

  if (racingPod) {
    const pod = makeMesh("F_RacePod", createDome(topWidth * 0.85, 16, 8), accentMat);
    root.addChild(doc.createNode("race_pod").setMesh(pod).setTranslation([0, height, 0.005]).setScale([0.72, 1.3, 1.45]));
  }

  root.addChild(doc.createNode("mount_stack").setTranslation([0, 0.004, 0]));
  root.addChild(doc.createNode("mount_cam").setTranslation([0, height * 0.5, topLen * 0.46]));
  root.addChild(doc.createNode("mount_vtx").setTranslation([0, 0.008, -topLen * 0.34]));
  root.addChild(doc.createNode("mount_battery").setTranslation([0, height + 0.004, -0.004]));
}

// ============================================================================
// Build Normalized OSS Hybrid Drone & Frame Assets
// ============================================================================

async function buildOssHybridFrameX500(outFile) {
  const srcDoc = await io.read(path.join(OSS_DIR, "x500-frame.glb"));
  const root = srcDoc.getRoot();

  // Attach carbon-weave & metallic materials
  const buf = root.listBuffers()[0];
  const tAlb = srcDoc.createTexture("carbon_albedo").setImage(TEX_BUFFERS.carbonAlbedo).setMimeType("image/png");
  const tNorm = srcDoc.createTexture("carbon_normal").setImage(TEX_BUFFERS.carbonNormal).setMimeType("image/png");
  const tRough = srcDoc.createTexture("alu_rough").setImage(TEX_BUFFERS.aluRough).setMimeType("image/png");

  // Remove pre-fitted electronics/battery so builder snaps modular components cleanly
  const removeNames = new Set([
    "battery_case",
    "attachment_flight_controller_case",
    "attachment_wifi_enclosure",
    "attachment_wifi_antenna",
    "attachment_bottom_unit_enclosure",
    "fpv_camera",
  ]);
  for (const node of root.listNodes()) {
    if (removeNames.has(node.getName())) {
      node.dispose();
    }
  }

  for (const m of root.listMaterials()) {
    const c = m.getBaseColorFactor();
    const isDark = c[0] < 0.2 && c[1] < 0.2 && c[2] < 0.2;
    if (isDark) {
      m.setBaseColorTexture(tAlb)
        .setNormalTexture(tNorm)
        .setNormalScale(0.65)
        .setMetallicFactor(0.18)
        .setRoughnessFactor(0.55);
    } else {
      m.setMetallicRoughnessTexture(tRough)
        .setMetallicFactor(0.75)
        .setRoughnessFactor(0.35);
    }
  }

  // Wrap in a scale group to fit ~0.28m span and shift Y so skids rest cleanly
  const scene = root.listScenes()[0];
  const baseNode = scene.listChildren()[0];
  const wrapper = srcDoc.createNode("AirframeRoot").setScale([0.75, 0.75, 0.75]).setTranslation([0, 0.145, 0]);
  scene.removeChild(baseNode);
  wrapper.addChild(baseNode);
  scene.addChild(wrapper);

  // Add exact R3F mount sockets scaled into local space
  const s = 0.75;
  wrapper.addChild(srcDoc.createNode("mount_motor_1").setTranslation([-0.1768, 0.009, 0.1768]));
  wrapper.addChild(srcDoc.createNode("mount_motor_2").setTranslation([0.1768, 0.009, 0.1768]));
  wrapper.addChild(srcDoc.createNode("mount_motor_3").setTranslation([-0.1768, 0.009, -0.1768]));
  wrapper.addChild(srcDoc.createNode("mount_motor_4").setTranslation([0.1768, 0.009, -0.1768]));
  wrapper.addChild(srcDoc.createNode("mount_stack").setTranslation([0, 0.02, 0]));
  wrapper.addChild(srcDoc.createNode("mount_cam").setTranslation([0, 0.012, 0.095]));
  wrapper.addChild(srcDoc.createNode("mount_vtx").setTranslation([0, 0.022, -0.075]));
  wrapper.addChild(srcDoc.createNode("mount_battery").setTranslation([0, -0.055, 0]));

  // Keep buffer valid
  void buf;
  await io.write(path.join(MODELS_DIR, outFile), srcDoc);
}

async function buildOssFullX500Drone(outFile) {
  const srcDoc = await io.read(path.join(OSS_DIR, "x500-frame.glb"));
  const propDoc = await io.read(path.join(OSS_DIR, "base-drone-prop.glb"));
  const root = srcDoc.getRoot();
  const scene = root.listScenes()[0];

  const tAlb = srcDoc.createTexture("carbon_albedo").setImage(TEX_BUFFERS.carbonAlbedo).setMimeType("image/png");
  const tNorm = srcDoc.createTexture("carbon_normal").setImage(TEX_BUFFERS.carbonNormal).setMimeType("image/png");
  for (const m of root.listMaterials()) {
    const c = m.getBaseColorFactor();
    if (c[0] < 0.2 && c[1] < 0.2 && c[2] < 0.2) {
      m.setBaseColorTexture(tAlb).setNormalTexture(tNorm).setMetallicFactor(0.2).setRoughnessFactor(0.5);
    } else {
      m.setMetallicFactor(0.75).setRoughnessFactor(0.32);
    }
  }

  // Copy sculpted propeller mesh from OSS base-drone-prop.glb into srcDoc
  const srcBuf = root.listBuffers()[0];
  const pPrim = propDoc.getRoot().listMeshes()[0].listPrimitives()[0];
  const propMat = srcDoc.createMaterial("SculptedProp").setBaseColorFactor([0.04, 0.56, 0.86, 0.88]).setAlphaMode("BLEND").setRoughnessFactor(0.2);
  const newPrim = srcDoc.createPrimitive()
    .setAttribute("POSITION", srcDoc.createAccessor().setType("VEC3").setArray(pPrim.getAttribute("POSITION").getArray()).setBuffer(srcBuf))
    .setAttribute("NORMAL", srcDoc.createAccessor().setType("VEC3").setArray(pPrim.getAttribute("NORMAL").getArray()).setBuffer(srcBuf))
    .setIndices(srcDoc.createAccessor().setType("SCALAR").setArray(pPrim.getIndices().getArray()).setBuffer(srcBuf))
    .setMaterial(propMat);
  const propMesh = srcDoc.createMesh("RealProp").addPrimitive(newPrim);

  const baseNode = scene.listChildren()[0];
  const motorPos = [
    [-0.1768, 0.015, 0.1768],
    [0.1768, 0.015, 0.1768],
    [-0.1768, 0.015, -0.1768],
    [0.1768, 0.015, -0.1768],
  ];
  motorPos.forEach(([x, y, z], i) => {
    baseNode.addChild(
      srcDoc.createNode(`prop_${i + 1}`)
        .setMesh(propMesh)
        .setTranslation([x, y + 0.012, z])
        .setScale([0.0145, 0.0145, 0.0145])
        .setRotation(quatY(i * 0.9))
    );
  });

  const wrapper = srcDoc.createNode("DroneRoot").setScale([0.78, 0.78, 0.78]).setTranslation([0, 0.15, 0]);
  scene.removeChild(baseNode);
  wrapper.addChild(baseNode);
  scene.addChild(wrapper);

  await io.write(path.join(MODELS_DIR, outFile), srcDoc);
}

async function buildOssFullHexaDrone(outFile, { propColor = [0.96, 0.62, 0.06, 0.9], withThermalPod = false } = {}) {
  const srcDoc = await io.read(path.join(OSS_DIR, "eams-hexa-frame.glb"));
  const propDoc = await io.read(path.join(OSS_DIR, "base-drone-prop.glb"));
  const root = srcDoc.getRoot();
  const scene = root.listScenes()[0];

  const tAlb = srcDoc.createTexture("carbon_albedo").setImage(TEX_BUFFERS.carbonAlbedo).setMimeType("image/png");
  const tNorm = srcDoc.createTexture("carbon_normal").setImage(TEX_BUFFERS.carbonNormal).setMimeType("image/png");
  for (const m of root.listMaterials()) {
    const c = m.getBaseColorFactor();
    if (c[0] < 0.25 && c[1] < 0.25 && c[2] < 0.25) {
      m.setBaseColorTexture(tAlb).setNormalTexture(tNorm).setMetallicFactor(0.22).setRoughnessFactor(0.48);
    } else {
      m.setMetallicFactor(0.8).setRoughnessFactor(0.32);
    }
  }

  const srcBuf = root.listBuffers()[0];
  const pPrim = propDoc.getRoot().listMeshes()[0].listPrimitives()[0];
  const propMat = srcDoc.createMaterial("HexaProp").setBaseColorFactor(propColor).setAlphaMode("BLEND").setRoughnessFactor(0.22);
  const newPrim = srcDoc.createPrimitive()
    .setAttribute("POSITION", srcDoc.createAccessor().setType("VEC3").setArray(pPrim.getAttribute("POSITION").getArray()).setBuffer(srcBuf))
    .setAttribute("NORMAL", srcDoc.createAccessor().setType("VEC3").setArray(pPrim.getAttribute("NORMAL").getArray()).setBuffer(srcBuf))
    .setIndices(srcDoc.createAccessor().setType("SCALAR").setArray(pPrim.getIndices().getArray()).setBuffer(srcBuf))
    .setMaterial(propMat);
  const propMesh = srcDoc.createMesh("RealHexaProp").addPrimitive(newPrim);

  const baseNode = scene.listChildren()[0];
  const hexCoords = [
    [-0.265, 0.008, -0.459],
    [-0.53, 0.008, 0],
    [-0.265, 0.008, 0.459],
    [0.265, 0.008, 0.459],
    [0.53, 0.008, 0],
    [0.265, 0.008, -0.459],
  ];
  hexCoords.forEach(([x, y, z], i) => {
    baseNode.addChild(
      srcDoc.createNode(`hex_prop_${i + 1}`)
        .setMesh(propMesh)
        .setTranslation([x, y, z])
        .setScale([0.024, 0.024, 0.024])
        .setRotation(quatY(i * 0.7))
    );
  });

  if (withThermalPod) {
    const podMat = srcDoc.createMaterial("ThermalAccent").setBaseColorFactor([0.02, 0.56, 0.86, 1]).setMetallicFactor(0.8).setRoughnessFactor(0.25);
    const podGeom = createChamferBox(0.11, 0.09, 0.12, 0.008);
    const podPrim = srcDoc.createPrimitive()
      .setAttribute("POSITION", srcDoc.createAccessor().setType("VEC3").setArray(podGeom.positions).setBuffer(srcBuf))
      .setAttribute("NORMAL", srcDoc.createAccessor().setType("VEC3").setArray(podGeom.normals).setBuffer(srcBuf))
      .setIndices(srcDoc.createAccessor().setType("SCALAR").setArray(podGeom.indices).setBuffer(srcBuf))
      .setMaterial(podMat);
    baseNode.addChild(
      srcDoc.createNode("thermal_pod")
        .setMesh(srcDoc.createMesh("ThermalPod").addPrimitive(podPrim))
        .setTranslation([0, -0.22, 0.12])
    );
  }

  const wrapper = srcDoc.createNode("DroneRoot").setScale([0.42, 0.42, 0.42]).setTranslation([0, 0.19, 0]);
  scene.removeChild(baseNode);
  wrapper.addChild(baseNode);
  scene.addChild(wrapper);

  await io.write(path.join(MODELS_DIR, outFile), srcDoc);
}

async function buildOssCinemaDrone(outFile) {
  const srcDoc = await io.read(path.join(OSS_DIR, "amv-drone.glb"));
  const root = srcDoc.getRoot();
  const scene = root.listScenes()[0];
  const child = scene.listChildren()[0];
  const b = getBounds(scene);
  const cx = (b.min[0] + b.max[0]) / 2;
  const cy = b.min[1];
  const cz = (b.min[2] + b.max[2]) / 2;
  const maxSpan = Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]);
  const s = 0.44 / maxSpan;

  const wrapper = srcDoc.createNode("DroneRoot").setScale([s, s, s]).setTranslation([-cx * s, -cy * s, -cz * s]);
  scene.removeChild(child);
  wrapper.addChild(child);
  scene.addChild(wrapper);

  await io.write(path.join(MODELS_DIR, outFile), srcDoc);
}

// ============================================================================
// High-Craft Technical Blueprint SVG Posters
// ============================================================================

function writePosterSvg(filename, title, subtitle, badge, accentHex = "#F59E0B", variant = "quad") {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 540" width="800" height="540">
  <defs>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#1E293B" stroke-width="1"/>
    </pattern>
    <radialGradient id="glow" cx="50%" cy="46%" r="48%">
      <stop offset="0%" stop-color="${accentHex}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#0B1120" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="540" fill="#0B1120"/>
  <rect width="800" height="540" fill="url(#grid)"/>
  <rect width="800" height="540" fill="url(#glow)"/>
  <g stroke="#334155" stroke-width="1">
    <line x1="40" y1="60" x2="760" y2="60"/>
    <line x1="40" y1="470" x2="760" y2="470"/>
    <circle cx="400" cy="255" r="165" fill="none" stroke-dasharray="4 6"/>
    <circle cx="400" cy="255" r="105" fill="none" stroke="#1E293B"/>
  </g>
  ${
    variant === "quad"
      ? `<g transform="translate(400,255)">
          <path d="M-125,-98 L-28,-22 M125,-98 L28,-22 M-125,98 L-28,22 M125,98 L28,22" stroke="#334155" stroke-width="16" stroke-linecap="round"/>
          <path d="M-125,-98 L-28,-22 M125,-98 L28,-22 M-125,98 L-28,22 M125,98 L28,22" stroke="#64748B" stroke-width="6" stroke-linecap="round"/>
          <rect x="-36" y="-68" width="72" height="136" rx="10" fill="#1E293B" stroke="${accentHex}" stroke-width="2.5"/>
          <rect x="-22" y="-42" width="44" height="84" rx="4" fill="#0F172A" stroke="#475569" stroke-width="1"/>
          <circle cx="-125" cy="-98" r="62" fill="${accentHex}" fill-opacity="0.1" stroke="${accentHex}" stroke-width="1.8" stroke-dasharray="10 5"/>
          <circle cx="125" cy="-98" r="62" fill="${accentHex}" fill-opacity="0.1" stroke="${accentHex}" stroke-width="1.8" stroke-dasharray="10 5"/>
          <circle cx="-125" cy="98" r="62" fill="${accentHex}" fill-opacity="0.1" stroke="${accentHex}" stroke-width="1.8" stroke-dasharray="10 5"/>
          <circle cx="125" cy="98" r="62" fill="${accentHex}" fill-opacity="0.1" stroke="${accentHex}" stroke-width="1.8" stroke-dasharray="10 5"/>
          <circle cx="-125" cy="-98" r="16" fill="#0F172A" stroke="#94A3B8" stroke-width="2"/>
          <circle cx="125" cy="-98" r="16" fill="#0F172A" stroke="#94A3B8" stroke-width="2"/>
          <circle cx="-125" cy="98" r="16" fill="#0F172A" stroke="#94A3B8" stroke-width="2"/>
          <circle cx="125" cy="98" r="16" fill="#0F172A" stroke="#94A3B8" stroke-width="2"/>
          <circle cx="0" cy="-76" r="10" fill="#0284C7"/>
        </g>`
      : `<g transform="translate(400,255)">
          <rect x="-72" y="-72" width="144" height="144" rx="16" fill="#1E293B" stroke="${accentHex}" stroke-width="2.5"/>
          <circle cx="0" cy="0" r="42" fill="${accentHex}" fill-opacity="0.16" stroke="${accentHex}" stroke-width="2"/>
          <circle cx="0" cy="0" r="18" fill="#0F172A" stroke="#94A3B8" stroke-width="2"/>
        </g>`
  }
  <text x="48" y="44" fill="${accentHex}" font-family="monospace" font-size="13" font-weight="700" letter-spacing="1.5">${badge}</text>
  <text x="752" y="44" text-anchor="end" fill="#64748B" font-family="monospace" font-size="12">CAD TELEMETRY // PBR GLB</text>
  <text x="48" y="502" fill="#F8FAFC" font-family="sans-serif" font-size="22" font-weight="700">${title}</text>
  <text x="48" y="524" fill="#94A3B8" font-family="monospace" font-size="13">${subtitle}</text>
</svg>`;
  fs.writeFileSync(path.join(POSTERS_DIR, filename), svg, "utf8");
}

async function generateAll() {
  console.log("Building realistic textured + OSS hybrid .glb models...");

  // 1. Frames (including real Holybro X500 OSS carbon chassis for 7-inch!)
  for (const spec of [
    { filename: "frame-5inch.glb", armSpanX: 0.095, armSpanZ: 0.088, armWidth: 0.017, topLen: 0.148, topWidth: 0.044, height: 0.026, accent: "amber" },
    { filename: "frame-race.glb", armSpanX: 0.088, armSpanZ: 0.084, armWidth: 0.013, topLen: 0.125, topWidth: 0.034, height: 0.024, accent: "amber", racingPod: true },
    { filename: "frame-cinewhoop.glb", armSpanX: 0.068, armSpanZ: 0.068, armWidth: 0.013, topLen: 0.112, topWidth: 0.038, height: 0.024, ducted: true, accent: "cyan" },
  ]) {
    const { doc, mat, makeMesh } = createStudioDoc();
    const root = doc.createNode("AirframeRoot");
    doc.createScene().addChild(root);
    addSculptedFrame(doc, root, makeMesh, mat, spec);
    await io.write(path.join(MODELS_DIR, spec.filename), doc);
  }
  await buildOssHybridFrameX500("frame-7inch.glb");

  // 2. Motors (12-pole copper stator + fluted vented CNC bells)
  for (const spec of [
    { filename: "motor-2306.glb", radius: 0.0145, height: 0.017, accent: "amber" },
    { filename: "motor-2207.glb", radius: 0.014, height: 0.0185, accent: "cyan" },
    { filename: "motor-2806.glb", radius: 0.0175, height: 0.019, accent: "cyan" },
    { filename: "motor-2004.glb", radius: 0.012, height: 0.013, accent: "amber" },
  ]) {
    const { doc, mat, makeMesh } = createStudioDoc();
    const root = doc.createNode("MotorRoot");
    doc.createScene().addChild(root);
    addMotorAssembly(doc, root, makeMesh, mat, spec);
    await io.write(path.join(MODELS_DIR, spec.filename), doc);
  }

  // 3. Sculpted Twisted Airfoil Propellers
  for (const spec of [
    { filename: "prop-5inch.glb", radius: 0.064, blades: 3, accent: "cyan" },
    { filename: "prop-7inch.glb", radius: 0.088, blades: 2, accent: "carbon" },
    { filename: "prop-35inch.glb", radius: 0.043, blades: 5, accent: "cyan" },
  ]) {
    const { doc, mat, makeMesh } = createStudioDoc();
    const root = doc.createNode("PropRoot");
    doc.createScene().addChild(root);
    addPropAssembly(doc, root, makeMesh, mat, spec);
    await io.write(path.join(MODELS_DIR, spec.filename), doc);
  }

  // 4. Textured Dual-Tier FC/ESC Stacks
  for (const spec of [
    { filename: "stack-30mm.glb", size: 0.036, accent: "amber" },
    { filename: "stack-20mm.glb", size: 0.026, accent: "cyan" },
  ]) {
    const { doc, mat, makeMesh } = createStudioDoc();
    const root = doc.createNode("StackRoot");
    doc.createScene().addChild(root);
    addStackAssembly(doc, root, makeMesh, mat, spec);
    await io.write(path.join(MODELS_DIR, spec.filename), doc);
  }

  // 5. Cameras & 2-Axis Gimbal
  for (const spec of [
    { filename: "cam-hd.glb", width: 0.020, gimbal: false },
    { filename: "cam-analog.glb", width: 0.018, gimbal: false },
    { filename: "cam-gimbal.glb", width: 0.026, gimbal: true },
  ]) {
    const { doc, mat, makeMesh } = createStudioDoc();
    const root = doc.createNode("CameraRoot");
    doc.createScene().addChild(root);
    addCameraAssembly(doc, root, makeMesh, mat, spec);
    await io.write(path.join(MODELS_DIR, spec.filename), doc);
  }

  // 6. VTX & RHCP Lollipop Antennas
  for (const spec of [
    { filename: "vtx-digital.glb", digital: true },
    { filename: "vtx-analog.glb", digital: false },
  ]) {
    const { doc, mat, makeMesh } = createStudioDoc();
    const root = doc.createNode("VtxRoot");
    doc.createScene().addChild(root);
    addVtxAssembly(doc, root, makeMesh, mat, spec);
    await io.write(path.join(MODELS_DIR, spec.filename), doc);
  }

  // 7. Carbon-Wrapped LiPo / Li-Ion Packs with Straps & XT60 Leads
  for (const spec of [
    { filename: "battery-6s.glb", len: 0.078, w: 0.038, h: 0.035, accent: "amber", cylindrical: false },
    { filename: "battery-4s.glb", len: 0.072, w: 0.034, h: 0.024, accent: "cyan", cylindrical: false },
    { filename: "battery-liion.glb", len: 0.088, w: 0.064, h: 0.042, accent: "cyan", cylindrical: true },
  ]) {
    const { doc, mat, makeMesh } = createStudioDoc();
    const root = doc.createNode("BatteryRoot");
    doc.createScene().addChild(root);
    addBatteryAssembly(doc, root, makeMesh, mat, spec);
    await io.write(path.join(MODELS_DIR, spec.filename), doc);
  }

  // 8. Complete RTF Drones (OSS + High-Detail Sculpted CAD Assemblies)
  await buildOssFullX500Drone("drone-longrange.glb");
  await buildOssFullHexaDrone("drone-industrial.glb");
  await buildOssFullHexaDrone("drone-utility.glb", {
    propColor: [0.02, 0.56, 0.86, 0.88],
    withThermalPod: true,
  });
  await buildOssCinemaDrone("drone-cinema.glb");

  for (const spec of [
    {
      filename: "drone-freestyle.glb",
      armSpanX: 0.095,
      armSpanZ: 0.088,
      armWidth: 0.017,
      topLen: 0.148,
      topWidth: 0.044,
      height: 0.026,
      propRadius: 0.064,
      blades: 3,
      accent: "amber",
      propAccent: "cyan",
    },
    {
      filename: "drone-freestyle-cyan.glb",
      armSpanX: 0.098,
      armSpanZ: 0.092,
      armWidth: 0.019,
      topLen: 0.152,
      topWidth: 0.046,
      height: 0.028,
      propRadius: 0.064,
      blades: 3,
      accent: "cyan",
      propAccent: "amber",
    },
    {
      filename: "drone-whoop.glb",
      armSpanX: 0.068,
      armSpanZ: 0.068,
      armWidth: 0.013,
      topLen: 0.112,
      topWidth: 0.038,
      height: 0.024,
      propRadius: 0.043,
      blades: 5,
      ducted: true,
      accent: "cyan",
      propAccent: "amber",
    },
    {
      filename: "drone-micro75.glb",
      armSpanX: 0.052,
      armSpanZ: 0.052,
      armWidth: 0.010,
      topLen: 0.088,
      topWidth: 0.030,
      height: 0.020,
      propRadius: 0.033,
      blades: 3,
      ducted: true,
      racingPod: true,
      accent: "amber",
      propAccent: "cyan",
    },
    {
      filename: "drone-sub250.glb",
      armSpanX: 0.082,
      armSpanZ: 0.076,
      armWidth: 0.012,
      topLen: 0.135,
      topWidth: 0.036,
      height: 0.022,
      propRadius: 0.052,
      blades: 2,
      accent: "cyan",
      propAccent: "carbon",
    },
    {
      filename: "drone-racing.glb",
      armSpanX: 0.088,
      armSpanZ: 0.084,
      armWidth: 0.013,
      topLen: 0.125,
      topWidth: 0.034,
      height: 0.024,
      propRadius: 0.062,
      blades: 3,
      racingPod: true,
      accent: "amber",
      propAccent: "amber",
    },
  ]) {
    const { doc, mat, makeMesh } = createStudioDoc();
    const root = doc.createNode("DroneRoot");
    doc.createScene().addChild(root);

    addSculptedFrame(doc, root, makeMesh, mat, spec);
    const mCoords = [
      [-spec.armSpanX, 0.0055, spec.armSpanZ],
      [spec.armSpanX, 0.0055, spec.armSpanZ],
      [-spec.armSpanX, 0.0055, -spec.armSpanZ],
      [spec.armSpanX, 0.0055, -spec.armSpanZ],
    ];
    mCoords.forEach((pos, idx) => {
      addMotorAssembly(doc, root, makeMesh, mat, {
        radius: spec.ducted ? 0.012 : 0.0145,
        height: spec.ducted ? 0.013 : 0.017,
        accent: spec.accent,
        pos,
      });
      addPropAssembly(doc, root, makeMesh, mat, {
        radius: spec.propRadius,
        blades: spec.blades,
        accent: spec.propAccent,
        pos: [pos[0], pos[1] + (spec.ducted ? 0.014 : 0.018), pos[2]],
        spinOffset: idx * 0.65,
        nodeName: `prop_rotor_${idx + 1}`,
      });
    });

    addStackAssembly(doc, root, makeMesh, mat, {
      size: spec.ducted ? 0.026 : 0.036,
      accent: spec.accent,
      pos: [0, 0.004, 0],
    });
    addCameraAssembly(doc, root, makeMesh, mat, {
      width: 0.02,
      gimbal: false,
      pos: [0, spec.height * 0.5, spec.topLen * 0.46],
    });
    addVtxAssembly(doc, root, makeMesh, mat, {
      digital: spec.accent === "cyan",
      pos: [0, 0.008, -spec.topLen * 0.34],
    });
    addBatteryAssembly(doc, root, makeMesh, mat, {
      len: spec.ducted ? 0.068 : 0.078,
      w: spec.ducted ? 0.032 : 0.038,
      h: spec.ducted ? 0.024 : 0.034,
      accent: spec.accent,
      pos: [0, spec.height + 0.004, -0.004],
    });

    await io.write(path.join(MODELS_DIR, spec.filename), doc);
  }

  // 9. Update Posters
  const dronePosters = [
    ["apex-x5-pro.svg", "AeroForge Apex X5 Pro", "5-IN 6S FREESTYLE // 412G // 168 KM/H", "FPV FREESTYLE", "#F59E0B"],
    ["vortex-5s-street.svg", "Vortex 5S Bando Edition", "5-IN HDZERO // 438G // 162 KM/H", "FPV FREESTYLE", "#F59E0B"],
    ["cinehawk-4k-pro.svg", "CineHawk 4K Pro Gimbal", "3-AXIS 1-IN CMOS // 28 MIN FLIGHT", "CINEMATIC CAMERA", "#0284C7"],
    ["lumina-cinewhoop-35.svg", "Lumina 3.5\" Cinewhoop", "DUCTED 4K O3 // 345G // 11 MIN", "CINEMATIC CAMERA", "#0284C7"],
    ["horizon-lr7-explorer.svg", "Horizon LR7 Mountain Cruiser", "7-IN X500 CHASSIS // 34 MIN // 18 KM", "LONG RANGE", "#0284C7"],
    ["nomad-4-sub250.svg", "Nomad 4 Sub-250 Explorer", "238G AUW // 24 MIN // 4S LI-ION", "LONG RANGE", "#0284C7"],
    ["agrisurvey-m600.svg", "AgriSurvey M600 Industrial", "HEXA RTK GNSS // 1.8KG PAYLOAD // IP54", "INDUSTRIAL", "#F59E0B"],
    ["terra-inspect-ip54.svg", "TerraInspect IP54 Utility", "THERMAL + 18X ZOOM // 38 MIN", "INDUSTRIAL", "#F59E0B"],
    ["nano-whoop-75.svg", "NanoWhoop 75 Pro", "75MM 1S BRUSHLESS // 34G AUW", "MICRO TINYWHOOP", "#0284C7"],
    ["stratos-r1-pod.svg", "Stratos R1 Spec Racer", "215 KM/H // 318G // HDZERO RACE", "RACING", "#F59E0B"],
  ];
  for (const [fn, t, sub, b, c] of dronePosters) {
    writePosterSvg(fn, t, sub, b, c, "quad");
  }

  console.log("Generated all realistic textured & OSS hybrid .glb assets.");
}

generateAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
