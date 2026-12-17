"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { LazyHeroAppleScene } from "@/components/home/LazyHeroAppleScene";
import { IconAirframeSocket } from "@/components/brand/AeroForgeBrand";

export function HomeShowcaseClient() {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef<number>(0);
  const [activeAct, setActiveAct] = useState(0);

  useEffect(() => {
    function handleScroll() {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);

      const raw = Math.max(0, Math.min(1, -rect.top / totalScrollable));
      scrollProgressRef.current = raw;

      if (raw < 0.22) setActiveAct(0);
      else if (raw < 0.45) setActiveAct(1);
      else if (raw < 0.74) setActiveAct(2);
      else setActiveAct(3);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="bg-[#050811] text-white">
      {/* Apple-Style Sticky 3D Scroll Showcase (Zero product cards, pure attraction) */}
      <div ref={containerRef} className="relative h-[520vh]">
        {/* Sticky Full-Viewport Three.js Stage */}
        <div className="landing-drone-stage sticky top-0 h-screen w-full overflow-hidden">

          {/* Three.js Choreographed Canvas */}
          <div className="absolute inset-0">
            <LazyHeroAppleScene scrollProgressRef={scrollProgressRef} />
          </div>

          {/* Act 1: Hero Arrival (0% - 22%) */}
          <div
            className={`pointer-events-none absolute inset-0 mx-auto flex max-w-7xl flex-col justify-between px-6 py-12 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-10 lg:py-16 ${
              activeAct === 0
                ? "opacity-100 translate-y-0"
                : "opacity-0 -translate-y-6"
            }`}
          >
            <div className="max-w-xl pt-4 lg:pt-10">
              <h1 className="landing-title font-display text-5xl font-bold tracking-[-0.05em] sm:text-6xl lg:text-8xl lg:leading-[0.98]">
                AeroForge <span className="landing-title-accent">X1.</span>
              </h1>
              <p className="landing-copy mt-6 max-w-md text-lg font-medium leading-relaxed sm:text-xl">
                Monocoque carbon. Titanium propulsion. Sculpted for uncompromised
                aerial precision.
              </p>
              <div
                className={`mt-8 flex flex-wrap gap-3 ${
                  activeAct === 0 ? "pointer-events-auto" : "pointer-events-none"
                }`}
              >
                <Link
                  href="/builder"
                  className="landing-cta landing-cta-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                >
                  <IconAirframeSocket className="landing-cta-icon h-4 w-4" />
                  <span>Open 3D Configurator</span>
                </Link>
                <Link
                  href="/drones"
                  className="landing-cta landing-cta-secondary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium"
                >
                  <span>Explore Fleet</span>
                  <ArrowRight className="landing-cta-arrow h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <ArrowDown className="h-4 w-4 animate-bounce text-amber-400" />
              <span>Scroll to explore the architecture</span>
            </div>
          </div>

          {/* Act 2: Propulsion Close-Up (22% - 45%) */}
          <div
            className={`pointer-events-none absolute inset-0 mx-auto flex max-w-7xl items-end px-6 pb-16 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-10 lg:items-center ${
              activeAct === 1
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-6"
            }`}
          >
            <div className="max-w-md">
              <h2 className="landing-title font-display text-4xl font-bold tracking-[-0.04em] sm:text-6xl">
                12-Pole Titanium Propulsion.
              </h2>
              <p className="landing-copy mt-5 text-base leading-relaxed sm:text-lg">
                High-fill copper stators seated inside vented 7075 CNC bells
                drive cambered carbon scimitar blades with instant vector
                authority.
              </p>
            </div>
          </div>

          {/* Act 3: Exploded Teardown (45% - 74%) */}
          <div
            className={`pointer-events-none absolute inset-0 mx-auto flex max-w-7xl items-end px-6 pb-16 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-10 lg:items-start lg:pt-16 ${
              activeAct === 2
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-6"
            }`}
          >
            <div className="max-w-lg">
              <h2 className="landing-title font-display text-4xl font-bold tracking-[-0.04em] sm:text-6xl">
                Seven Modular Layers.
              </h2>
              <p className="landing-copy mt-5 text-base leading-relaxed sm:text-lg">
                Elastomer-isolated dual-tier flight electronics, 3-axis cinema
                optics, contoured endurance cell spine, and quick-release carbon
                arms—machined to 0.05 mm tolerance.
              </p>
            </div>
          </div>

          {/* Act 4: Reassembly Finale (74% - 100%) */}
          <div
            className={`pointer-events-none absolute inset-0 mx-auto flex max-w-7xl flex-col items-center justify-end px-6 pb-14 text-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-10 ${
              activeAct === 3
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-6"
            }`}
          >
            <h2 className="landing-title font-display text-4xl font-bold tracking-[-0.04em] sm:text-6xl">
              Engineered to Fly Your Way.
            </h2>
            <p className="landing-copy mt-4 max-w-xl text-base">
              Assemble your own multirotor in real-time 3D or inspect the
              complete ready-to-fly lineup.
            </p>
            <div
              className={`mt-7 flex flex-wrap justify-center gap-3.5 ${
                activeAct === 3 ? "pointer-events-auto" : "pointer-events-none"
              }`}
            >
              <Link
                href="/builder"
                className="landing-cta landing-cta-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold"
              >
                <IconAirframeSocket className="landing-cta-icon h-4 w-4" />
                <span>Launch 3D Studio</span>
              </Link>
              <Link
                href="/drones"
                className="landing-cta landing-cta-secondary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold"
              >
                <span>View All Drones</span>
                <ArrowRight className="landing-cta-arrow h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
