"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "@/types/domain";
import type { BuilderCameraPreset, BuilderGlbUrls } from "./BuilderCanvas";

const DynamicBuilderCanvas = dynamic(() => import("./BuilderCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center carbon-bay text-slate-300">
      <div className="text-center font-mono text-xs text-slate-600">
        <div className="mx-auto mb-2 h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-sky-600" />
        Loading 3D airframe sockets...
      </div>
    </div>
  ),
});

export function LazyBuilderCanvas(props: {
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
  return <DynamicBuilderCanvas {...props} />;
}
