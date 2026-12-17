"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Ring,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface ExplodeNode {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  offset: THREE.Vector3;
}

const HERO_MATERIAL_FINISHES: Record<
  string,
  { color: string; roughness: number; metalness?: number }
> = {
  AeroGraphite: { color: "#29343b", roughness: 0.46, metalness: 0.38 },
  TitaniumTrim: { color: "#c1c5c4", roughness: 0.3, metalness: 0.88 },
  CNC_Gunmetal: { color: "#343d42", roughness: 0.38, metalness: 0.84 },
  AnodizedAmber: { color: "#c18b42", roughness: 0.34, metalness: 0.8 },
  TelemetryCyan: { color: "#4b9eaa", roughness: 0.34, metalness: 0.72 },
  CopperWindings: { color: "#b66e48", roughness: 0.3, metalness: 0.88 },
  MatteElastomer: { color: "#25292b", roughness: 0.84, metalness: 0.04 },
  MultiCoatOptics: { color: "#285362", roughness: 0.12, metalness: 0.28 },
};

function ChoreographedDrone({
  scrollProgressRef,
}: {
  scrollProgressRef: React.RefObject<number>;
}) {
  const gltf = useGLTF("/models/hero-showpiece.glb");
  const { camera } = useThree();

  const droneGroupRef = useRef<THREE.Group>(null);
  const washRingRef = useRef<THREE.Mesh>(null);
  const sweepLightRef = useRef<THREE.PointLight>(null);
  const smoothedProgress = useRef(0);

  const { sceneClone, rotors, blurDiscs, explodeNodes } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const foundRotors: THREE.Object3D[] = [];
    const foundDiscs: THREE.Mesh[] = [];
    const eNodes: ExplodeNode[] = [];

    const offsetMap: Record<string, THREE.Vector3> = {
      layer_canopy: new THREE.Vector3(0, 0.145, 0),
      layer_battery: new THREE.Vector3(0, 0.088, 0),
      layer_stack: new THREE.Vector3(0, 0.042, 0),
      layer_gimbal: new THREE.Vector3(0, -0.015, 0.085),
      layer_skids: new THREE.Vector3(0, -0.055, 0),
      hero_motor_1: new THREE.Vector3(-0.04, 0.038, 0.036),
      hero_motor_2: new THREE.Vector3(0.04, 0.038, 0.036),
      hero_motor_3: new THREE.Vector3(-0.04, 0.038, -0.036),
      hero_motor_4: new THREE.Vector3(0.04, 0.038, -0.036),
      hero_rotor_1: new THREE.Vector3(-0.045, 0.098, 0.04),
      hero_rotor_2: new THREE.Vector3(0.045, 0.098, 0.04),
      hero_rotor_3: new THREE.Vector3(-0.045, 0.098, -0.04),
      hero_rotor_4: new THREE.Vector3(0.045, 0.098, -0.04),
    };

    clone.traverse((obj) => {
      if (obj.name.startsWith("hero_rotor_")) {
        foundRotors.push(obj);
      }
      if (obj.name.startsWith("rotor_blur_disc_") && (obj as THREE.Mesh).isMesh) {
        foundDiscs.push(obj as THREE.Mesh);
      }
      if (offsetMap[obj.name]) {
        eNodes.push({
          obj,
          basePos: obj.position.clone(),
          offset: offsetMap[obj.name],
        });
      }
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const originalMaterials = Array.isArray(m.material) ? m.material : [m.material];
        const materials = originalMaterials.map((material) => material.clone());
        m.material = Array.isArray(m.material) ? materials : materials[0];
        materials.forEach((material) => {
          if (material instanceof THREE.MeshStandardMaterial) {
            material.envMapIntensity = Math.max(material.envMapIntensity, 0.95);
            const finish = HERO_MATERIAL_FINISHES[material.name];
            if (finish) {
              material.color.set(finish.color);
              material.roughness = finish.roughness;
              if (finish.metalness !== undefined) material.metalness = finish.metalness;
            }
          }
        });
      }
    });

    return {
      sceneClone: clone,
      rotors: foundRotors,
      blurDiscs: foundDiscs,
      explodeNodes: eNodes,
    };
  }, [gltf.scene]);

  // Smooth camera path keyframes across the 4 scroll acts (framed cleanly so drone sits opposite editorial copy)
  const camPosCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.30, 0.41, 0.40),   // 0.00: Elevated product view keeps the frame below the horizon
        new THREE.Vector3(0.28, 0.39, 0.31),   // 0.25: Propulsion & motor close-up
        new THREE.Vector3(0.54, 0.59, 0.58),   // 0.52: Wide exploded teardown
        new THREE.Vector3(-0.34, 0.51, 0.48),  // 0.78: Reassembly orbit sweep
        new THREE.Vector3(0.0, 0.47, 0.48),    // 1.00: Symmetrical finale reveal
      ]),
    []
  );

  const camTargetCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.13, 0.04, 0.0),   // Shift camera target left -> drone renders cleanly on right
        new THREE.Vector3(-0.08, 0.04, 0.04),
        new THREE.Vector3(-0.13, 0.065, 0.0),
        new THREE.Vector3(0.0, 0.04, 0.0),
        new THREE.Vector3(0.0, -0.015, 0.0),   // Elevate drone slightly above bottom finale CTA
      ]),
    []
  );

  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const rawP = scrollProgressRef.current ?? 0;
    smoothedProgress.current = THREE.MathUtils.damp(
      smoothedProgress.current,
      rawP,
      5.5,
      delta
    );
    const p = Math.max(0, Math.min(1, smoothedProgress.current));

    // 1. Camera choreography along smooth spline + subtle mouse parallax
    camPosCurve.getPointAt(p, tmpPos);
    camTargetCurve.getPointAt(p, tmpTarget);
    tmpPos.x += state.pointer.x * 0.028;
    tmpPos.y += state.pointer.y * 0.018;

    camera.position.copy(tmpPos);
    camera.lookAt(tmpTarget);

    // 2. Exploded Teardown Curve: rises smoothly from 0.40->0.56, holds, locks back 0.70->0.86
    const explodeIn = smoothstep(0.38, 0.54, p);
    const explodeOut = 1 - smoothstep(0.70, 0.86, p);
    const explodeAmount = explodeIn * explodeOut;

    for (const en of explodeNodes) {
      en.obj.position.set(
        en.basePos.x + en.offset.x * explodeAmount,
        en.basePos.y + en.offset.y * explodeAmount,
        en.basePos.z + en.offset.z * explodeAmount
      );
    }

    // 3. Rotor RPM & Motion Blur Disc opacity (slows during teardown so blades are crisp)
    const fastSpin = 1 - explodeAmount * 0.88;
    const rpm = 8 + 38 * fastSpin;
    rotors.forEach((rotor, idx) => {
      const dir = idx === 0 || idx === 3 ? 1 : -1;
      rotor.rotation.y += dir * delta * rpm;
    });

    blurDiscs.forEach((disc) => {
      const mat = disc.material as THREE.MeshStandardMaterial;
      mat.opacity = 0.14 * fastSpin;
    });

    // 4. Aerodynamic drone attitude + hover float + subtle scroll yaw rotation
    if (droneGroupRef.current) {
      const bankPhase = smoothstep(0.15, 0.40, p) * (1 - smoothstep(0.40, 0.55, p));
      droneGroupRef.current.position.y = 0.055 + Math.sin(t * 1.15) * 0.0025;
      droneGroupRef.current.rotation.y =
        0.25 + p * Math.PI * 0.35 + state.pointer.x * 0.045;
      droneGroupRef.current.rotation.x =
        0.045 + bankPhase * 0.08 + Math.sin(t * 0.8) * 0.009 - state.pointer.y * 0.03;
      droneGroupRef.current.rotation.z =
        -0.035 - bankPhase * 0.09 + Math.cos(t * 0.7) * 0.009;
    }

    // 5. Sweeping volumetric rim light & ground rotor wash ring
    if (sweepLightRef.current) {
      sweepLightRef.current.position.x = Math.cos(p * Math.PI * 2 + t * 0.25) * 0.9;
      sweepLightRef.current.position.z = Math.sin(p * Math.PI * 2 + t * 0.25) * 0.9;
    }

    if (washRingRef.current) {
      const mat = washRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (0.24 + Math.sin(t * 3.2) * 0.08) * (1 - explodeAmount * 0.5);
      washRingRef.current.scale.setScalar(1 + Math.sin(t * 3.2) * 0.03);
    }
  });

  return (
    <group>
      <pointLight
        ref={sweepLightRef}
        position={[0.8, 0.45, 0.6]}
        intensity={1.1}
        color="#e5ae45"
        distance={3.5}
      />
      <pointLight position={[0, 1.15, 0.25]} intensity={0.8} color="#edb84a" distance={3.2} />

      <group ref={droneGroupRef} position={[0, 0.055, 0]} scale={0.82}>
        <primitive object={sceneClone} />
      </group>

      <Ring
        ref={washRingRef}
        args={[0.175, 0.181, 72]}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.001, 0]}
      >
        <meshBasicMaterial color="#b7c2bd" transparent opacity={0.11} />
      </Ring>

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.006, 0]}
        receiveShadow
      >
        <planeGeometry args={[1000, 1000]} />
        <meshPhysicalMaterial
          color="#111416"
          metalness={0.42}
          roughness={0.42}
          clearcoat={0.38}
          clearcoatRoughness={0.32}
          envMapIntensity={0.72}
        />
      </mesh>

    </group>
  );
}

export default function HeroAppleScrollScene({
  scrollProgressRef,
}: {
  scrollProgressRef: React.RefObject<number>;
}) {
  useEffect(() => {
    useGLTF.preload("/models/hero-showpiece.glb");
  }, []);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      camera={{ position: [0.27, 0.39, 0.30], fov: 35, near: 0.01, far: 20 }}
    >
      <Environment files="/hdri/studio.hdr" environmentIntensity={0.42} />

      <ambientLight intensity={0.2} color="#c6c9c3" />
      <directionalLight
        position={[1.8, 2.8, 1.6]}
        intensity={1.9}
        color="#edb84a"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight
        position={[-1.8, 1.2, -1.6]}
        intensity={0.58}
        color="#b3c1c4"
      />
      <directionalLight position={[-0.5, 1.4, 2]} intensity={0.52} color="#d5bc92" />

      <Suspense fallback={null}>
        <ChoreographedDrone scrollProgressRef={scrollProgressRef} />
        <ContactShadows
          position={[0, 0, 0]}
          opacity={0.62}
          scale={0.9}
          blur={2.4}
          color="#020617"
        />
      </Suspense>
    </Canvas>
  );
}
