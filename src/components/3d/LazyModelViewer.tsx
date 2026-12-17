"use client";

import dynamic from "next/dynamic";
import type { Hotspot3D } from "@/types/domain";
import type { OrbitPreset } from "./ModelViewerClient";

const DynamicModelViewer = dynamic(() => import("./ModelViewerClient"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] w-full items-center justify-center rounded-lg border border-slate-800 carbon-bay text-slate-400">
      <div className="text-center font-mono text-xs">
        <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-2 border-slate-600 border-t-amber-400" />
        INITIALIZING 3D VIEWPORT...
      </div>
    </div>
  ),
});

interface LazyModelViewerProps {
  glbUrl: string;
  posterUrl: string;
  alt: string;
  hotspots?: Hotspot3D[];
  presets?: OrbitPreset[];
  heightClass?: string;
  showPresets?: boolean;
  onSceneClickCoordinates?: (pos: string, normal: string) => void;
}

export function LazyModelViewer(props: LazyModelViewerProps) {
  return <DynamicModelViewer {...props} />;
}
