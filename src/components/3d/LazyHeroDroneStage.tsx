"use client";

import dynamic from "next/dynamic";

const DynamicHeroDroneStage = dynamic(() => import("./HeroDroneStage"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[380px] w-full items-center justify-center sm:h-[470px]">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-700 border-t-amber-400" />
    </div>
  ),
});

export function LazyHeroDroneStage(props: {
  glbUrl: string;
  posterUrl: string;
  alt: string;
}) {
  return <DynamicHeroDroneStage {...props} />;
}
