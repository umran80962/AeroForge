"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Box, X } from "lucide-react";

// Keep at most 1 card in live WebGL mode at once so browser WebGL context limit is never exceeded
let activeCardListener: ((activeId: string | null) => void) | null = null;
const listeners = new Set<(activeId: string | null) => void>();

function claimActiveCard(id: string | null) {
  for (const fn of listeners) fn(id);
}

export function InteractiveCardStage({
  cardKey,
  href,
  glbUrl,
  posterUrl,
  alt,
  orbit = "38deg 62deg auto",
}: {
  cardKey: string;
  href: string;
  glbUrl: string;
  posterUrl: string;
  alt: string;
  orbit?: string;
}) {
  const [active3D, setActive3D] = useState(false);
  const [mvReady, setMvReady] = useState(false);

  useEffect(() => {
    const handler = (id: string | null) => {
      setActive3D(id === cardKey);
    };
    listeners.add(handler);
    activeCardListener = handler;
    void activeCardListener;
    return () => {
      listeners.delete(handler);
    };
  }, [cardKey]);

  useEffect(() => {
    if (!active3D) return;
    let mounted = true;
    import("@google/model-viewer").then(() => {
      if (mounted) setMvReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [active3D]);

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[radial-gradient(circle_at_50%_42%,#ffffff_0%,#e8eef5_58%,#cbd5e1_100%)]">
      {active3D && mvReady ? (
        <model-viewer
          src={glbUrl}
          poster={posterUrl}
          alt={alt}
          camera-controls
          auto-rotate
          tone-mapping="neutral"
          environment-image="/hdri/studio.hdr"
          shadow-intensity="1.35"
          shadow-softness="0.9"
          exposure="1.15"
          camera-orbit={orbit}
          interaction-prompt="none"
          style={{ width: "100%", height: "100%", display: "block" }}
        />
      ) : (
        <Link href={href} className="block h-full w-full">
          <img
            src={posterUrl}
            alt={alt}
            className="h-full w-full object-contain transition-transform duration-300 hover:scale-[1.03]"
          />
        </Link>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          claimActiveCard(active3D ? null : cardKey);
        }}
        title={active3D ? "Exit 3D preview" : "Rotate in live 3D"}
        className={`absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-[10px] font-bold shadow-sm transition-colors ${
          active3D
            ? "bg-slate-900 text-amber-400"
            : "border border-slate-300/90 bg-white/90 text-slate-800 hover:border-slate-900 hover:bg-white"
        }`}
      >
        {active3D ? (
          <>
            <X className="h-3 w-3" />
            <span>Close 3D</span>
          </>
        ) : (
          <>
            <Box className="h-3 w-3 text-sky-600" />
            <span>Live 3D</span>
          </>
        )}
      </button>
    </div>
  );
}
