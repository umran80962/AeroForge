"use client";

import dynamic from "next/dynamic";
import type React from "react";

const DynamicAppleScene = dynamic(() => import("./HeroAppleScrollScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-800 border-t-amber-400" />
    </div>
  ),
});

export function LazyHeroAppleScene({
  scrollProgressRef,
}: {
  scrollProgressRef: React.RefObject<number>;
}) {
  return <DynamicAppleScene scrollProgressRef={scrollProgressRef} />;
}
