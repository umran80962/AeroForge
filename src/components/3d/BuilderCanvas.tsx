"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Grid,
  OrbitControls,
  Ring,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";
import type { ComponentType } from "@/types/domain";

export type BuilderCameraPreset =
  | "overview"
  | "stack"
  | "propulsion"
  | "camera"
  | "battery";

export interface BuilderGlbUrls {
  frameUrl: string;
  motorUrl: string;
  propUrl: string;
  stackUrl: string;
  cameraUrl: string;
  vtxUrl: string;
  batteryUrl: string;
}

interface SocketMap {
  motors: THREE.Vector3[];
  stack: THREE.Vector3;
  cam: THREE.Vector3;
  vtx: THREE.Vector3;
  battery: THREE.Vector3;
}

const DEFAULT_SOCKETS: SocketMap = {
  motors: [
    new THREE.Vector3(-0.095, 0.005, 0.088),
    new THREE.Vector3(0.095, 0.005, 0.088),
    new THREE.Vector3(-0.095, 0.005, -0.088),
    new THREE.Vector3(0.095, 0.005, -0.088),
  ],
  stack: new THREE.Vector3(0, 0.006, 0),
  cam: new THREE.Vector3(0, 0.014, 0.07),
  vtx: new THREE.Vector3(0, 0.014, -0.05),
  battery: new THREE.Vector3(0, 0.04, -0.005),
};

function cloneAndStyle(
  scene: THREE.Object3D,
  highlighted: boolean,
  wireframe: boolean,
  accentHex = 0x0284c7
): THREE.Object3D {
  const cloned = scene.clone(true);
  cloned.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      if (mesh.material) {
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        mat.wireframe = wireframe;
        if (highlighted) {
          mat.emissive = new THREE.Color(accentHex);
          mat.emissiveIntensity = 0.6;
        }
        mesh.material = mat;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    }
  });
  return cloned;
}

function MountedPart({
  url,
  position,
  explodeOffset,
  exploded,
  highlighted,
  wireframe,
  spinY = false,
}: {
  url: string;
  position: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  exploded: boolean;
  highlighted: boolean;
  wireframe: boolean;
  spinY?: boolean;
}) {
  const gltf = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);
  const obj = useMemo(
    () => cloneAndStyle(gltf.scene, highlighted, wireframe),
    [gltf.scene, highlighted, wireframe]
  );

  useEffect(() => {
    return () => {
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else if (m.material) {
            m.material.dispose();
          }
        }
      });
    };
  }, [obj]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const targetX = position.x + (exploded ? explodeOffset.x : 0);
    const targetY = position.y + (exploded ? explodeOffset.y : 0);
    const targetZ = position.z + (exploded ? explodeOffset.z : 0);
    const t = 1 - Math.exp(-8 * delta);
    groupRef.current.position.lerp(
      new THREE.Vector3(targetX, targetY, targetZ),
      t
    );
    if (spinY) {
      groupRef.current.rotation.y += delta * 11.5;
    } else {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        0,
        t
      );
    }
  });

  return (
    <group ref={groupRef} position={[position.x, position.y, position.z]}>
      <primitive object={obj} />
    </group>
  );
}

function DroneAssembly({
  urls,
  exploded,
  hoveredType,
  spinProps,
  wireframe,
}: {
  urls: BuilderGlbUrls;
  exploded: boolean;
  hoveredType: ComponentType | null;
  spinProps: boolean;
  wireframe: boolean;
}) {
  const frameGltf = useGLTF(urls.frameUrl);
  const motorGltf = useGLTF(urls.motorUrl);

  const frameObj = useMemo(
    () => cloneAndStyle(frameGltf.scene, hoveredType === "FRAME", wireframe, 0xf59e0b),
    [frameGltf.scene, hoveredType, wireframe]
  );

  useEffect(() => {
    return () => {
      frameObj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else if (m.material) {
            m.material.dispose();
          }
        }
      });
    };
  }, [frameObj]);

  // Extract socket coordinates directly from Frame GLB named mount nodes
  const sockets = useMemo<SocketMap>(() => {
    frameGltf.scene.updateMatrixWorld(true);
    const getPos = (name: string, fallback: THREE.Vector3) => {
      const node = frameGltf.scene.getObjectByName(name);
      if (!node) return fallback.clone();
      const v = new THREE.Vector3();
      node.getWorldPosition(v);
      return v;
    };

    return {
      motors: [
        getPos("mount_motor_1", DEFAULT_SOCKETS.motors[0]),
        getPos("mount_motor_2", DEFAULT_SOCKETS.motors[1]),
        getPos("mount_motor_3", DEFAULT_SOCKETS.motors[2]),
        getPos("mount_motor_4", DEFAULT_SOCKETS.motors[3]),
      ],
      stack: getPos("mount_stack", DEFAULT_SOCKETS.stack),
      cam: getPos("mount_cam", DEFAULT_SOCKETS.cam),
      vtx: getPos("mount_vtx", DEFAULT_SOCKETS.vtx),
      battery: getPos("mount_battery", DEFAULT_SOCKETS.battery),
    };
  }, [frameGltf.scene]);

  const propMountOffset = useMemo(() => {
    motorGltf.scene.updateMatrixWorld(true);
    const propNode = motorGltf.scene.getObjectByName("mount_prop");
    if (!propNode) return new THREE.Vector3(0, 0.018, 0);
    const v = new THREE.Vector3();
    propNode.getWorldPosition(v);
    return v;
  }, [motorGltf.scene]);

  const motorExplodeOffsets = useMemo(
    () => [
      new THREE.Vector3(-0.025, 0.038, 0.025),
      new THREE.Vector3(0.025, 0.038, 0.025),
      new THREE.Vector3(-0.025, 0.038, -0.025),
      new THREE.Vector3(0.025, 0.038, -0.025),
    ],
    []
  );

  const propExplodeOffsets = useMemo(
    () => [
      new THREE.Vector3(-0.03, 0.09, 0.03),
      new THREE.Vector3(0.03, 0.09, 0.03),
      new THREE.Vector3(-0.03, 0.09, -0.03),
      new THREE.Vector3(0.03, 0.09, -0.03),
    ],
    []
  );

  return (
    <group>
      <primitive object={frameObj} />

      {sockets.motors.map((pos, idx) => (
        <MountedPart
          key={`motor-${idx}-${urls.motorUrl}`}
          url={urls.motorUrl}
          position={pos}
          explodeOffset={motorExplodeOffsets[idx]}
          exploded={exploded}
          highlighted={hoveredType === "MOTOR"}
          wireframe={wireframe}
        />
      ))}

      {sockets.motors.map((pos, idx) => (
        <MountedPart
          key={`prop-${idx}-${urls.propUrl}`}
          url={urls.propUrl}
          position={pos.clone().add(propMountOffset)}
          explodeOffset={propExplodeOffsets[idx]}
          exploded={exploded}
          highlighted={hoveredType === "PROPELLER"}
          wireframe={wireframe}
          spinY={spinProps}
        />
      ))}

      <MountedPart
        url={urls.stackUrl}
        position={sockets.stack}
        explodeOffset={new THREE.Vector3(0, 0.048, 0)}
        exploded={exploded}
        highlighted={hoveredType === "FC_ESC_STACK"}
        wireframe={wireframe}
      />

      <MountedPart
        url={urls.cameraUrl}
        position={sockets.cam}
        explodeOffset={new THREE.Vector3(0, 0.015, 0.068)}
        exploded={exploded}
        highlighted={hoveredType === "CAMERA_GIMBAL"}
        wireframe={wireframe}
      />

      <MountedPart
        url={urls.vtxUrl}
        position={sockets.vtx}
        explodeOffset={new THREE.Vector3(0, 0.035, -0.065)}
        exploded={exploded}
        highlighted={hoveredType === "VTX_RECEIVER"}
        wireframe={wireframe}
      />

      <MountedPart
        url={urls.batteryUrl}
        position={sockets.battery}
        explodeOffset={new THREE.Vector3(0, 0.1, 0)}
        exploded={exploded}
        highlighted={hoveredType === "BATTERY"}
        wireframe={wireframe}
      />
    </group>
  );
}

const CAMERA_PRESETS: Record<
  BuilderCameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [0.32, 0.24, 0.34], target: [0, 0.03, 0] },
  stack: { pos: [0.09, 0.27, 0.15], target: [0, 0.02, 0] },
  propulsion: { pos: [0.25, 0.13, 0.23], target: [0.09, 0.02, 0.08] },
  camera: { pos: [0.13, 0.09, 0.25], target: [0, 0.02, 0.07] },
  battery: { pos: [-0.23, 0.19, -0.23], target: [0, 0.05, -0.01] },
};

function CameraRig({
  preset,
  controlsRef,
  autoRotate,
}: {
  preset: BuilderCameraPreset;
  controlsRef: React.RefObject<React.ComponentRef<typeof OrbitControls> | null>;
  autoRotate: boolean;
}) {
  const { camera } = useThree();
  const desired = CAMERA_PRESETS[preset];
  const transitionFrames = useRef(0);

  useEffect(() => {
    transitionFrames.current = 45;
  }, [preset]);

  useFrame((_, delta) => {
    if (transitionFrames.current > 0) {
      transitionFrames.current -= 1;
      const alpha = 1 - Math.exp(-7 * delta);
      camera.position.lerp(new THREE.Vector3(...desired.pos), alpha);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(
          new THREE.Vector3(...desired.target),
          alpha
        );
        controlsRef.current.update();
      }
    } else if (autoRotate && controlsRef.current) {
      controlsRef.current.update();
    }
  });

  return null;
}

class CanvasErrorBoundary extends React.Component<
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

export default function BuilderCanvas({
  urls,
  exploded,
  cameraPreset,
  hoveredType,
  spinProps,
  wireframe = false,
  autoRotate = false,
  lightingMode = "studio",
  posterFallbackUrl,
}: {
  urls: BuilderGlbUrls;
  exploded: boolean;
  cameraPreset: BuilderCameraPreset;
  hoveredType: ComponentType | null;
  spinProps: boolean;
  wireframe?: boolean;
  autoRotate?: boolean;
  lightingMode?: "studio" | "rim";
  posterFallbackUrl: string;
}) {
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls> | null>(
    null
  );

  const bgHex = lightingMode === "studio" ? "#e2e8f0" : "#162033";

  return (
    <CanvasErrorBoundary
      fallback={
        <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-6 text-center">
          <img
            src={posterFallbackUrl}
            alt="Drone assembly preview"
            className="max-h-60 object-contain"
          />
          <p className="mt-3 font-mono text-xs text-amber-700">
            3D WebGL context unavailable — showing studio blueprint.
          </p>
        </div>
      }
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: lightingMode === "studio" ? 1.12 : 1.25,
        }}
        camera={{ position: [0.32, 0.24, 0.34], fov: 38, near: 0.01, far: 20 }}
      >
        <color attach="background" args={[bgHex]} />
        <fog attach="fog" args={[bgHex, 1.3, 2.8]} />

        <Environment
          files="/hdri/studio.hdr"
          environmentIntensity={lightingMode === "studio" ? 1.05 : 0.85}
        />

        <ambientLight intensity={lightingMode === "studio" ? 0.55 : 0.35} />
        <directionalLight
          position={[1.5, 2.5, 1.5]}
          intensity={lightingMode === "studio" ? 1.85 : 1.5}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
        />
        <directionalLight
          position={[-1.6, 1.1, -1.4]}
          intensity={lightingMode === "rim" ? 1.8 : 0.85}
          color="#38bdf8"
        />
        <pointLight
          position={[0.4, 0.15, -0.6]}
          intensity={lightingMode === "rim" ? 1.2 : 0.4}
          color="#f59e0b"
        />

        <Suspense fallback={null}>
          <DroneAssembly
            urls={urls}
            exploded={exploded}
            hoveredType={hoveredType}
            spinProps={spinProps}
            wireframe={wireframe}
          />
          <ContactShadows
            position={[0, -0.014, 0]}
            opacity={lightingMode === "studio" ? 0.42 : 0.65}
            scale={0.9}
            blur={2.0}
          />
        </Suspense>

        {/* Calibrated Turntable Reference Ring */}
        <Ring
          args={[0.205, 0.21, 64]}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.0145, 0]}
        >
          <meshBasicMaterial color={lightingMode === "studio" ? "#94a3b8" : "#1e293b"} />
        </Ring>
        <Ring
          args={[0.145, 0.147, 64]}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.0145, 0]}
        >
          <meshBasicMaterial color="#0284c7" transparent opacity={0.45} />
        </Ring>

        <Grid
          position={[0, -0.015, 0]}
          args={[2.4, 2.4]}
          cellSize={0.04}
          cellThickness={0.5}
          cellColor={lightingMode === "studio" ? "#cbd5e1" : "#1f2c44"}
          sectionSize={0.2}
          sectionThickness={1}
          sectionColor={lightingMode === "studio" ? "#94a3b8" : "#334155"}
          fadeDistance={1.6}
        />

        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.07}
          autoRotate={autoRotate}
          autoRotateSpeed={1.2}
          minDistance={0.14}
          maxDistance={0.95}
          maxPolarAngle={Math.PI * 0.48}
        />
        <CameraRig
          preset={cameraPreset}
          controlsRef={controlsRef}
          autoRotate={autoRotate}
        />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
