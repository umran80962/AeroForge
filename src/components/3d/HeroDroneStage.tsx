"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  OrbitControls,
  Ring,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";
import { Compass, RotateCw } from "lucide-react";
import { IconRotorBlade } from "@/components/brand/AeroForgeBrand";

type HeroPresetKey = "iso" | "top" | "gimbal" | "propulsion" | "battery";

const HERO_PRESETS: Array<{
  key: HeroPresetKey;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}> = [
  { key: "iso", label: "3/4 Iso", pos: [0.31, 0.20, 0.34], target: [0, 0.045, 0] },
  { key: "top", label: "Top", pos: [0.02, 0.41, 0.06], target: [0, 0.03, 0] },
  { key: "gimbal", label: "Optics", pos: [0.05, 0.09, 0.29], target: [0, 0.035, 0.06] },
  { key: "propulsion", label: "Rotors", pos: [0.27, 0.13, 0.26], target: [0.07, 0.035, 0.06] },
  { key: "battery", label: "Rear", pos: [-0.27, 0.19, -0.28], target: [0, 0.05, -0.01] },
];

function SpinningFlagshipDrone({
  glbUrl,
  rotorSpeed,
}: {
  glbUrl: string;
  rotorSpeed: number;
}) {
  const gltf = useGLTF(glbUrl);
  const rootRef = useRef<THREE.Group>(null);
  const washRef = useRef<THREE.Mesh>(null);

  const { sceneClone, rotors } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const foundRotors: THREE.Object3D[] = [];

    clone.traverse((obj) => {
      if (
        obj.name.startsWith("prop_rotor_") ||
        /^prop_\d+$/.test(obj.name) ||
        /^hex_prop_\d+$/.test(obj.name)
      ) {
        foundRotors.push(obj);
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxHoriz = Math.max(size.x, size.z, 0.2);
    const targetSpan = 0.39;
    const s = targetSpan / maxHoriz;

    clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
    clone.scale.setScalar(s);

    return {
      sceneClone: clone,
      rotors: foundRotors,
    };
  }, [gltf.scene]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (rotorSpeed > 0) {
      rotors.forEach((rotor, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        rotor.rotation.y += dir * delta * rotorSpeed;
      });
    }

    // Dynamic forward-banked aerodynamic hover orientation + subtle stabilizing motion
    if (rootRef.current) {
      const hoverAmp = rotorSpeed > 0 ? 0.0055 : 0.0015;
      rootRef.current.position.y = 0.032 + Math.sin(t * 1.8) * hoverAmp;
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        rotorSpeed > 0 ? 0.08 + Math.sin(t * 1.1) * 0.025 : 0.03,
        0.08
      );
      rootRef.current.rotation.z = THREE.MathUtils.lerp(
        rootRef.current.rotation.z,
        rotorSpeed > 0 ? -0.06 + Math.cos(t * 0.9) * 0.025 : 0,
        0.08
      );
    }

    // Subtle downwash glow ring pulse beneath spinning rotors
    if (washRef.current) {
      const mat = washRef.current.material as THREE.MeshBasicMaterial;
      const pulse = rotorSpeed > 0 ? 0.22 + Math.sin(t * 3.5) * 0.08 : 0.04;
      mat.opacity = pulse;
      const scalePulse = rotorSpeed > 0 ? 1 + Math.sin(t * 3.5) * 0.035 : 0.95;
      washRef.current.scale.setScalar(scalePulse);
    }
  });

  return (
    <group>
      <group ref={rootRef} position={[0, 0.032, 0]} rotation={[0.08, 0.35, -0.06]}>
        <primitive object={sceneClone} />
      </group>

      {/* Subtle Aerospace Rotor-Wash Ring on Ground Plane */}
      <Ring
        ref={washRef}
        args={[0.165, 0.172, 64]}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.001, 0]}
      >
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.22} />
      </Ring>
    </group>
  );
}

function HeroCameraRig({
  preset,
  controlsRef,
  glbUrl,
}: {
  preset: HeroPresetKey;
  controlsRef: React.RefObject<React.ComponentRef<typeof OrbitControls> | null>;
  glbUrl: string;
}) {
  const { camera } = useThree();
  const targetPreset = HERO_PRESETS.find((p) => p.key === preset) ?? HERO_PRESETS[0];
  const frames = useRef(0);

  useEffect(() => {
    frames.current = 42;
  }, [preset, glbUrl]);

  useFrame((_, delta) => {
    if (frames.current <= 0) return;
    frames.current -= 1;
    const alpha = 1 - Math.exp(-7 * delta);
    camera.position.lerp(new THREE.Vector3(...targetPreset.pos), alpha);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(
        new THREE.Vector3(...targetPreset.target),
        alpha
      );
      controlsRef.current.update();
    }
  });

  return null;
}

class HeroErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export default function HeroDroneStage({
  glbUrl,
  posterUrl,
  alt,
}: {
  glbUrl: string;
  posterUrl: string;
  alt: string;
}) {
  const [preset, setPreset] = useState<HeroPresetKey>("iso");
  const [rotorSpeed, setRotorSpeed] = useState<number>(26);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls> | null>(
    null
  );

  function cycleRotorSpeed() {
    setRotorSpeed((prev) => (prev === 26 ? 44 : prev === 44 ? 0 : 26));
  }

  return (
    <div className="space-y-4">
      {/* Seamless cardless 3D stage with animated orbital telemetry rings behind the drone */}
      <div className="relative h-[400px] w-full sm:h-[490px]">
        <div
          className="animate-telemetry-pulse pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(14, 165, 233, 0.22) 0%, rgba(245, 158, 11, 0.06) 35%, rgba(11, 17, 32, 0) 68%)",
          }}
        />

        {/* Animated Orbital Precision Reticle Rings */}
        <svg
          viewBox="0 0 400 400"
          className="animate-orbit-slow pointer-events-none absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 opacity-20 sm:h-[420px] sm:w-[420px]"
          aria-hidden="true"
        >
          <circle
            cx="200"
            cy="200"
            r="186"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1"
            strokeDasharray="6 14"
          />
          <circle
            cx="200"
            cy="200"
            r="142"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="0.75"
            strokeDasharray="24 48"
          />
        </svg>

        <HeroErrorBoundary
          fallback={
            <img
              src={posterUrl}
              alt={alt}
              className="h-full w-full object-contain"
            />
          }
        >
          <Canvas
            shadows
            dpr={[1, 2]}
            gl={{
              antialias: true,
              alpha: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.28,
            }}
            camera={{
              position: HERO_PRESETS[0].pos,
              fov: 36,
              near: 0.01,
              far: 20,
            }}
          >
            <Environment files="/hdri/studio.hdr" environmentIntensity={1.2} />

            <ambientLight intensity={0.45} />
            <directionalLight
              position={[1.5, 2.5, 1.5]}
              intensity={2.1}
              castShadow
              shadow-mapSize={[1024, 1024]}
            />
            <directionalLight
              position={[-1.5, 1.1, -1.3]}
              intensity={1.25}
              color="#38bdf8"
            />
            <pointLight
              position={[0.45, 0.25, -0.55]}
              intensity={0.85}
              color="#f59e0b"
            />

            <Suspense fallback={null}>
              <SpinningFlagshipDrone glbUrl={glbUrl} rotorSpeed={rotorSpeed} />
              <ContactShadows
                position={[0, 0, 0]}
                opacity={0.6}
                scale={0.85}
                blur={2.4}
                color="#020617"
              />
            </Suspense>

            <OrbitControls
              ref={controlsRef}
              enableDamping
              enableZoom={false}
              dampingFactor={0.07}
              autoRotate={autoOrbit}
              autoRotateSpeed={1.05}
              minDistance={0.2}
              maxDistance={0.7}
              maxPolarAngle={Math.PI * 0.48}
            />
            <HeroCameraRig
              preset={preset}
              controlsRef={controlsRef}
              glbUrl={glbUrl}
            />
          </Canvas>
        </HeroErrorBoundary>
      </div>

      {/* Sleek Controls Row Centered Beneath Floating Drone */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 lg:justify-between">
        <div className="flex flex-wrap items-center gap-1">
          {HERO_PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPreset(p.key)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] transition-all ${
                preset === p.key
                  ? "bg-amber-400 font-semibold text-slate-950 shadow-sm"
                  : "bg-slate-800/75 text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Compass className="h-3 w-3" />
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={cycleRotorSpeed}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] transition-all ${
              rotorSpeed > 0
                ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40"
                : "bg-slate-800/75 text-slate-400 hover:text-white"
            }`}
          >
            <IconRotorBlade className="h-3.5 w-3.5" />
            {rotorSpeed === 44
              ? "Flight RPM"
              : rotorSpeed === 26
              ? "Idle Spin"
              : "Rotors Off"}
          </button>
          <button
            type="button"
            onClick={() => setAutoOrbit((v) => !v)}
            aria-pressed={autoOrbit}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] transition-all ${
              autoOrbit
                ? "bg-slate-800 text-amber-300 ring-1 ring-amber-400/40"
                : "bg-slate-800/75 text-slate-400 hover:text-white"
            }`}
          >
            <RotateCw className="h-3 w-3" />
            Orbit
          </button>
        </div>
      </div>
    </div>
  );
}
