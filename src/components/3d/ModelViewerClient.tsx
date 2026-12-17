"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  RotateCw,
  Sun,
  Compass,
  AlertTriangle,
  X,
  Eye,
  EyeOff,
  Maximize2,
} from "lucide-react";
import type { Hotspot3D } from "@/types/domain";

export interface OrbitPreset {
  id: string;
  label: string;
  orbit: string;
  target?: string;
}

export const DEFAULT_DRONE_ORBITS: OrbitPreset[] = [
  { id: "overview", label: "3/4 Iso", orbit: "40deg 64deg auto", target: "auto" },
  { id: "top", label: "Top Deck", orbit: "0deg 10deg auto", target: "auto" },
  { id: "gimbal", label: "Front Optics", orbit: "0deg 80deg auto", target: "auto" },
  { id: "propulsion", label: "Propulsion", orbit: "118deg 70deg auto", target: "auto" },
  { id: "battery", label: "Power Bay", orbit: "180deg 60deg auto", target: "auto" },
];

interface ModelViewerClientProps {
  glbUrl: string;
  posterUrl: string;
  alt: string;
  hotspots?: Hotspot3D[];
  presets?: OrbitPreset[];
  heightClass?: string;
  showPresets?: boolean;
  onSceneClickCoordinates?: (pos: string, normal: string) => void;
}

export default function ModelViewerClient({
  glbUrl,
  posterUrl,
  alt,
  hotspots = [],
  presets = DEFAULT_DRONE_ORBITS,
  heightClass = "h-[420px] sm:h-[480px]",
  showPresets = true,
  onSceneClickCoordinates,
}: ModelViewerClientProps) {
  const viewerRef = useRef<
    HTMLElement & {
      src?: string;
      cameraOrbit?: string;
      cameraTarget?: string;
      positionAndNormalFromPoint?: (
        x: number,
        y: number
      ) => { position: { toString: () => string }; normal: { toString: () => string } } | null;
    }
  >(null);

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [darkBay, setDarkBay] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [activePreset, setActivePreset] = useState<string>(
    presets[0]?.id ?? "overview"
  );
  const [activeHotspot, setActiveHotspot] = useState<Hotspot3D | null>(null);

  useEffect(() => {
    let mounted = true;
    import("@google/model-viewer")
      .then(() => {
        if (mounted) setReady(true);
      })
      .catch(() => {
        if (mounted) setLoadError(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setLoadError(false);
    setActiveHotspot(null);
  }, [glbUrl]);

  useEffect(() => {
    const el = viewerRef.current;
    if (!el || !ready) return;

    const handleError = () => setLoadError(true);
    el.addEventListener("error", handleError);
    return () => {
      el.removeEventListener("error", handleError);
    };
  }, [ready, glbUrl]);

  function applyOrbit(preset: OrbitPreset) {
    setActivePreset(preset.id);
    setAutoRotate(false);
    if (viewerRef.current) {
      viewerRef.current.cameraOrbit = preset.orbit;
      if (preset.target) {
        viewerRef.current.cameraTarget = preset.target;
      }
    }
  }

  function resetView() {
    const first = presets[0];
    if (first) {
      applyOrbit(first);
      setAutoRotate(true);
      setActiveHotspot(null);
    }
  }

  function focusHotspot(hs: Hotspot3D) {
    setActiveHotspot(hs);
    setAutoRotate(false);
    if (viewerRef.current) {
      viewerRef.current.cameraTarget = hs.position;
      viewerRef.current.cameraOrbit = "38deg 65deg 0.28m";
    }
  }

  function handleViewerClick(e: React.MouseEvent<HTMLElement>) {
    if (!onSceneClickCoordinates || !viewerRef.current?.positionAndNormalFromPoint) {
      return;
    }
    const hit = viewerRef.current.positionAndNormalFromPoint(e.clientX, e.clientY);
    if (hit) {
      onSceneClickCoordinates(hit.position.toString(), hit.normal.toString());
    }
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg border shadow-md transition-colors ${
        darkBay
          ? "border-slate-800 carbon-bay"
          : "border-slate-300 studio-light-bay"
      } ${heightClass}`}
    >
      {/* Top Studio HUD */}
      <div className="absolute left-3 right-3 top-3 z-20 flex flex-wrap items-center justify-end gap-2">

        <div className="flex flex-wrap items-center gap-1.5">
          {hotspots.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHotspots((v) => !v)}
              aria-pressed={showHotspots}
              className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                showHotspots
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white/90 text-slate-700 hover:border-slate-500"
              }`}
            >
              {showHotspots ? (
                <Eye className="h-3 w-3" />
              ) : (
                <EyeOff className="h-3 w-3" />
              )}
              Pins
            </button>
          )}
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-pressed={autoRotate}
            className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              autoRotate
                ? "border-amber-500 bg-amber-500 font-semibold text-slate-950"
                : "border-slate-300 bg-white/90 text-slate-700 hover:border-slate-500"
            }`}
          >
            <RotateCw className="h-3 w-3" />
            Spin
          </button>
          <button
            type="button"
            onClick={() => setDarkBay((v) => !v)}
            aria-pressed={darkBay}
            className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              darkBay
                ? "border-sky-500 bg-sky-600 text-white"
                : "border-slate-300 bg-white/90 text-slate-700 hover:border-slate-500"
            }`}
          >
            <Sun className="h-3 w-3" />
            {darkBay ? "Carbon Bay" : "Studio Light"}
          </button>
          <button
            type="button"
            onClick={resetView}
            title="Reset Camera"
            aria-label="Reset 3D Camera"
            className="inline-flex items-center rounded border border-slate-300 bg-white/90 p-1.5 text-slate-700 hover:border-slate-900"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* 3D Canvas or Graceful Poster Fallback */}
      {loadError ? (
        <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center">
          <img
            src={posterUrl}
            alt={alt}
            className="max-h-72 rounded object-contain"
          />
          <div className="mt-3 inline-flex items-center gap-1.5 rounded border border-amber-400 bg-white/90 px-3 py-1 font-mono text-xs text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5" />
            Studio Render Fallback Active
          </div>
        </div>
      ) : !ready ? (
        <div className="flex h-full w-full items-center justify-center">
          <img
            src={posterUrl}
            alt={alt}
            className="h-full w-full object-contain p-4"
          />
        </div>
      ) : (
        <model-viewer
          ref={viewerRef as never}
          src={glbUrl}
          poster={posterUrl}
          alt={alt}
          camera-controls
          auto-rotate={autoRotate || undefined}
          rotation-per-second="24deg"
          tone-mapping="neutral"
          environment-image="/hdri/studio.hdr"
          shadow-intensity="1.35"
          shadow-softness="0.9"
          exposure={darkBay ? "1.35" : "1.15"}
          camera-orbit={presets[0]?.orbit ?? "40deg 64deg auto"}
          interaction-prompt="none"
          onClick={handleViewerClick}
        >
          {showHotspots &&
            hotspots.map((hs, idx) => (
              <button
                key={hs.id}
                slot={`hotspot-${hs.id}`}
                type="button"
                data-position={hs.position}
                data-normal={hs.normal}
                data-active={activeHotspot?.id === hs.id ? "true" : "false"}
                onClick={(e) => {
                  e.stopPropagation();
                  focusHotspot(hs);
                }}
                className="hotspot-pin"
              >
                <span>{idx + 1}</span>
                <span className="hotspot-label">{hs.label}</span>
              </button>
            ))}
        </model-viewer>
      )}

      {/* Active Hotspot Telemetry Callout */}
      {activeHotspot && (
        <div className="absolute bottom-14 left-3 z-20 max-w-xs rounded-md border border-sky-500/60 bg-slate-950/92 p-3 text-white shadow-xl backdrop-blur-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">{activeHotspot.label}</h3>
            </div>
            <button
              type="button"
              aria-label="Close hotspot detail"
              onClick={() => setActiveHotspot(null)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {activeHotspot.detail}
          </p>
        </div>
      )}

      {/* Bottom Camera Presets */}
      {showPresets && presets.length > 0 && (
        <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyOrbit(p)}
                className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  activePreset === p.id
                    ? "border-slate-900 bg-slate-900 font-semibold text-amber-400"
                    : "border-slate-300 bg-white/90 text-slate-800 hover:border-slate-900"
                }`}
              >
                <Compass className="h-3 w-3" />
                {p.label}
              </button>
            ))}
          </div>
          <span className="hidden sm:inline rounded border border-slate-300/80 bg-white/85 px-2 py-0.5 font-mono text-[11px] text-slate-700">
            Drag to rotate · Scroll to zoom
          </span>
        </div>
      )}
    </div>
  );
}
