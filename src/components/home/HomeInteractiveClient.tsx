"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { LazyHeroDroneStage } from "@/components/3d/LazyHeroDroneStage";
import { InteractiveCardStage } from "@/components/store/InteractiveCardStage";
import {
  IconAirframeSocket,
  IconFlightCore,
  IconRotorBlade,
} from "@/components/brand/AeroForgeBrand";
import type { DroneCategory, DroneSpecs } from "@/types/domain";

export interface LandingDroneItem {
  id: number;
  slug: string;
  name: string;
  category: DroneCategory;
  tagline: string;
  price: number;
  stock: number;
  specsJson: string;
  glbUrl: string;
  posterUrl: string;
}

const MISSION_TABS: Array<{
  category: DroneCategory;
  label: string;
  summary: string;
}> = [
  {
    category: "FPV_FREESTYLE",
    label: "FPV Freestyle",
    summary:
      "5-inch T700 carbon platforms engineered for high-G acro flow, sub-4ms digital video, and crash-resilient arm geometry.",
  },
  {
    category: "CINEMATIC_CAMERA",
    label: "Cinematic Camera",
    summary:
      "3-axis stabilized gimbals and shrouded indoor cinewhoops isolating 4K/5.1K sensors from rotor vibration.",
  },
  {
    category: "LONG_RANGE",
    label: "Long Range",
    summary:
      "Efficiency-tuned deadcat airframes and Li-Ion packs delivering 24–34 minute endurance with M10 GNSS rescue.",
  },
  {
    category: "AGRICULTURE_INDUSTRIAL",
    label: "Industrial & Survey",
    summary:
      "Weather-sealed RTK multirotors carrying multispectral, LiDAR, and radiometric thermal inspection payloads.",
  },
  {
    category: "MICRO_TINYWHOOP",
    label: "Micro TinyWhoop",
    summary:
      "34g brushless indoor micro platforms with high-discharge BT2.0 connectors for tight architectural flight.",
  },
  {
    category: "RACING",
    label: "Spec Racing",
    summary:
      "Low-drag carbon racing pods calibrated for 215 km/h track sprints and multi-pilot fixed-latency digital feeds.",
  },
];

export function HomeInteractiveClient({
  allDrones,
}: {
  allDrones: LandingDroneItem[];
}) {
  const showcaseSlugs = [
    "apex-x5-pro",
    "cinehawk-4k-pro",
    "horizon-lr7-explorer",
    "agrisurvey-m600",
    "stratos-r1-pod",
  ];
  const showcaseDrones = showcaseSlugs
    .map((s) => allDrones.find((d) => d.slug === s))
    .filter((d): d is LandingDroneItem => Boolean(d));

  const heroPool =
    showcaseDrones.length > 0 ? showcaseDrones : allDrones.slice(0, 4);
  const [selectedSlug, setSelectedSlug] = useState(heroPool[0]?.slug ?? "");
  const [activeMission, setActiveMission] =
    useState<DroneCategory>("FPV_FREESTYLE");

  const activeDrone =
    heroPool.find((d) => d.slug === selectedSlug) ?? heroPool[0];
  const activeSpecs = activeDrone
    ? (JSON.parse(activeDrone.specsJson) as DroneSpecs)
    : null;

  const missionMeta =
    MISSION_TABS.find((m) => m.category === activeMission) ?? MISSION_TABS[0];
  const missionDrones = allDrones.filter((d) => d.category === activeMission);
  const missionLead = missionDrones[0] ?? activeDrone;
  const missionSpecs = missionLead
    ? (JSON.parse(missionLead.specsJson) as DroneSpecs)
    : null;

  return (
    <div>
      {/* Seamless Full-Bleed Hero Stage */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#080d1a] via-[#0e172a] to-[#0b1120] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="animate-reveal space-y-8 lg:col-span-5">
            <div className="space-y-5">
              <h1 className="font-display text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl lg:text-[54px] lg:leading-[1.04]">
                Carbon Airframes, Engineered to Spec.
              </h1>
              <p className="max-w-lg text-[15px] leading-relaxed text-slate-300 sm:text-base">
                Inspect bench-tested multirotors in live 3D or snap motors,
                flight stacks, optics, and batteries onto frame sockets with
                instant thrust-to-weight math.
              </p>
            </div>

            {/* Interactive Flagship Switcher */}
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-slate-400">
                Active 3D airframe
              </p>
              <div className="flex flex-wrap gap-2">
                {heroPool.map((d) => {
                  const active = d.slug === activeDrone?.slug;
                  return (
                    <button
                      key={d.slug}
                      type="button"
                      onClick={() => setSelectedSlug(d.slug)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                        active
                          ? "bg-white font-semibold text-slate-950 shadow-sm"
                          : "bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white"
                      }`}
                    >
                      {d.name.replace("AeroForge ", "")}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean Architectural Telemetry Bar */}
            {activeSpecs && activeDrone && (
              <dl
                key={activeDrone.slug}
                className="animate-reveal grid grid-cols-4 gap-4 border-y border-slate-800/90 py-5"
              >
                <div>
                  <dt className="text-xs text-slate-400">Top Speed</dt>
                  <dd className="mt-1 font-mono text-lg font-bold text-white">
                    {activeSpecs.maxSpeedKmh}
                    <span className="ml-0.5 text-xs font-normal text-slate-400">
                      kph
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Flight</dt>
                  <dd className="mt-1 font-mono text-lg font-bold text-sky-400">
                    {activeSpecs.flightTimeMins}
                    <span className="ml-0.5 text-xs font-normal text-sky-300/70">
                      m
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Mass</dt>
                  <dd className="mt-1 font-mono text-lg font-bold text-white">
                    {activeSpecs.weightGrams}
                    <span className="ml-0.5 text-xs font-normal text-slate-400">
                      g
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Price</dt>
                  <dd className="mt-1 font-mono text-lg font-bold text-amber-400">
                    ${activeDrone.price}
                  </dd>
                </div>
              </dl>
            )}

            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                href="/builder"
                className="inline-flex items-center gap-2 rounded-md bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 transition-all hover:-translate-y-0.5 hover:bg-amber-400"
              >
                <IconAirframeSocket className="h-4 w-4" />
                Launch 3D Configurator
              </Link>
              <Link
                href={activeDrone ? `/drones/${activeDrone.slug}` : "/drones"}
                className="inline-flex items-center gap-2 rounded-md border border-slate-700 px-5 py-3 text-sm font-semibold text-white transition-all hover:border-slate-500 hover:bg-slate-800/60"
              >
                Inspect {activeDrone?.name.replace("AeroForge ", "")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right 7 Columns: Cardless Floating Interactive 3D Drone */}
          <div className="lg:col-span-7">
            {activeDrone && (
              <LazyHeroDroneStage
                glbUrl={activeDrone.glbUrl}
                posterUrl={activeDrone.posterUrl}
                alt={activeDrone.name}
              />
            )}
          </div>
        </div>
      </section>

      {/* Interactive Mission & Performance Explorer */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Explore Platforms by Mission Profile
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Compare verified performance envelopes across six specialized
              airframe classes.
            </p>
          </div>
          <Link
            href="/drones"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800"
          >
            Browse full catalog ({allDrones.length})
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Interactive Mission Tabs */}
        <div className="mt-7 flex flex-wrap gap-2">
          {MISSION_TABS.map((m) => {
            const active = m.category === activeMission;
            return (
              <button
                key={m.category}
                type="button"
                onClick={() => setActiveMission(m.category)}
                className={`rounded-md px-4 py-2 text-sm font-semibold transition-all ${
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Active Mission Telemetry Comparison + Interactive 3D Preview */}
        {missionLead && missionSpecs && (
          <div
            key={missionLead.slug}
            className="animate-reveal mt-10 grid items-center gap-12 lg:grid-cols-12"
          >
            <div className="space-y-6 lg:col-span-6">
              <div>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  {missionMeta.label} — {missionLead.name}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {missionMeta.summary}
                </p>
              </div>

              {/* Dynamic Telemetry Envelope Bars */}
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700">
                    <span>Top Airspeed</span>
                    <span className="font-mono font-bold">
                      {missionSpecs.maxSpeedKmh} km/h
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-500"
                      style={{
                        width: `${Math.min(100, (missionSpecs.maxSpeedKmh / 220) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700">
                    <span>Flight Endurance</span>
                    <span className="font-mono font-bold">
                      {missionSpecs.flightTimeMins} mins
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-sky-600 transition-all duration-500"
                      style={{
                        width: `${Math.min(100, (missionSpecs.flightTimeMins / 45) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700">
                    <span>Link Range</span>
                    <span className="font-mono font-bold">
                      {missionSpecs.rangeKm} km
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-slate-900 transition-all duration-500"
                      style={{
                        width: `${Math.min(100, (missionSpecs.rangeKm / 20) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href={`/drones?category=${activeMission}`}
                  className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  Shop {missionMeta.label} ({missionDrones.length})
                </Link>
                <Link
                  href={`/drones/${missionLead.slug}`}
                  className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-900"
                >
                  Open 3D Inspector
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm">
                <InteractiveCardStage
                  cardKey={`mission-${missionLead.id}`}
                  href={`/drones/${missionLead.slug}`}
                  glbUrl={missionLead.glbUrl}
                  posterUrl={missionLead.posterUrl}
                  alt={missionLead.name}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Architectural Configurator Invitation */}
      <section className="border-t border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-5 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Snap 7 Subsystems Onto Live Frame Sockets.
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              Select carbon frames, 12-pole brushless motors, airfoil props,
              FC/ESC stacks, digital optics, VTX units, and battery packs. Our
              validator checks prop clearance, bolt patterns, and cell voltage
              in real time before assembly.
            </p>
            <div className="grid gap-6 pt-3 sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <IconRotorBlade className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <p className="text-sm font-bold">Thrust-to-Weight</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Real-time hover watts and flight minutes
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <IconFlightCore className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                <div>
                  <p className="text-sm font-bold">Voltage Guard</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Blocks 6S packs on 4S stacks or motors
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-bold">Bench Tested</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Order as a DIY kit or pre-tuned RTF
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 lg:col-span-5 lg:items-end">
            <div className="flex flex-wrap gap-3">
              <Link
                href="/builder"
                className="inline-flex items-center gap-2 rounded-md bg-sky-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-sky-500"
              >
                <IconAirframeSocket className="h-4 w-4" />
                Open 3D Configurator
              </Link>
              <Link
                href="/components"
                className="inline-flex items-center gap-2 rounded-md border border-slate-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-slate-500"
              >
                Browse Spare Parts
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
