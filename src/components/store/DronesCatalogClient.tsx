"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import type { DroneCategory, DroneSpecs } from "@/types/domain";
import { AddToCartButton } from "./AddToCartButton";
import { InteractiveCardStage } from "./InteractiveCardStage";

export interface DroneRow {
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
  featured: boolean;
}

const CATEGORIES: Array<{ value: string; label: string }> = [
  { value: "ALL", label: "All Categories" },
  { value: "FPV_FREESTYLE", label: "FPV Freestyle" },
  { value: "CINEMATIC_CAMERA", label: "Cinematic Camera" },
  { value: "LONG_RANGE", label: "Long Range" },
  { value: "AGRICULTURE_INDUSTRIAL", label: "Agriculture / Industrial" },
  { value: "MICRO_TINYWHOOP", label: "Micro TinyWhoop" },
  { value: "RACING", label: "Racing" },
];

export function DronesCatalogClient({
  initialDrones,
  initialCategory = "ALL",
}: {
  initialDrones: DroneRow[];
  initialCategory?: string;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [maxPrice, setMaxPrice] = useState(4000);
  const [minFlightTime, setMinFlightTime] = useState(0);
  const [cameraFilter, setCameraFilter] = useState("ALL");
  const [inStockOnly, setInStockOnly] = useState(false);

  const filtered = useMemo(() => {
    return initialDrones.filter((d) => {
      const specs = JSON.parse(d.specsJson) as DroneSpecs;
      if (category !== "ALL" && d.category !== category) return false;
      if (d.price > maxPrice) return false;
      if (specs.flightTimeMins < minFlightTime) return false;
      if (inStockOnly && d.stock <= 0) return false;
      if (cameraFilter !== "ALL") {
        const cam = specs.cameraResolution.toLowerCase();
        if (cameraFilter === "4K" && !cam.includes("4k") && !cam.includes("5.1k")) {
          return false;
        }
        if (cameraFilter === "THERMAL" && !cam.includes("thermal") && !cam.includes("multispectral")) {
          return false;
        }
        if (cameraFilter === "LOW_LATENCY" && !cam.includes("hdzero") && !cam.includes("tvl") && !cam.includes("720p")) {
          return false;
        }
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !d.name.toLowerCase().includes(q) &&
          !d.tagline.toLowerCase().includes(q) &&
          !specs.cameraResolution.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    initialDrones,
    category,
    maxPrice,
    minFlightTime,
    cameraFilter,
    inStockOnly,
    search,
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Ready-to-Fly Drones
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter by mission profile, endurance, optics class, and live stock.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500">
          SHOWING {filtered.length} OF {initialDrones.length} PLATFORMS
        </span>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 grid gap-4 rounded-md border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label
            htmlFor="drone-search"
            className="block font-mono text-[11px] font-semibold text-slate-500"
          >
            SEARCH AIRFRAMES
          </label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="drone-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Apex, 4K, Li-Ion, RTK..."
              className="w-full rounded border border-slate-300 py-1.5 pl-8 pr-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="drone-cat"
            className="block font-mono text-[11px] font-semibold text-slate-500"
          >
            CATEGORY
          </label>
          <select
            id="drone-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="drone-cam"
            className="block font-mono text-[11px] font-semibold text-slate-500"
          >
            OPTICS CLASS
          </label>
          <select
            id="drone-cam"
            value={cameraFilter}
            onChange={(e) => setCameraFilter(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          >
            <option value="ALL">All Optics</option>
            <option value="4K">4K / 5.1K Cinema</option>
            <option value="LOW_LATENCY">HDZero / Analog Race</option>
            <option value="THERMAL">Thermal / Multispectral</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="drone-flight"
            className="block font-mono text-[11px] font-semibold text-slate-500"
          >
            MIN FLIGHT: {minFlightTime}m
          </label>
          <input
            id="drone-flight"
            type="range"
            min={0}
            max={40}
            step={5}
            value={minFlightTime}
            onChange={(e) => setMinFlightTime(Number(e.target.value))}
            className="mt-2.5 w-full accent-slate-900"
          />
        </div>

        <div className="flex flex-col justify-between">
          <label
            htmlFor="drone-price"
            className="block font-mono text-[11px] font-semibold text-slate-500"
          >
            MAX PRICE: ${maxPrice}
          </label>
          <input
            id="drone-price"
            type="range"
            min={150}
            max={4000}
            step={50}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="mt-1 w-full accent-slate-900"
          />
          <label className="mt-2 flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded border-slate-300"
            />
            In-stock only
          </label>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-md border border-slate-200 bg-white p-10 text-center">
          <SlidersHorizontal className="mx-auto h-6 w-6 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            No matching airframes
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Relax your flight time or price ceiling filters, or configure a
            custom rig in the 3D Builder.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((drone) => {
            const specs = JSON.parse(drone.specsJson) as DroneSpecs;
            return (
              <article
                key={drone.id}
                className="flex flex-col overflow-hidden rounded-md border border-slate-200 bg-white"
              >
                <InteractiveCardStage
                  cardKey={`drone-card-${drone.id}`}
                  href={`/drones/${drone.slug}`}
                  glbUrl={drone.glbUrl}
                  posterUrl={drone.posterUrl}
                  alt={drone.name}
                />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                      {drone.category.replace("_", " ")}
                    </span>
                    <span
                      className={
                        drone.stock > 0
                          ? "font-semibold text-emerald-700"
                          : "font-semibold text-rose-600"
                      }
                    >
                      {drone.stock > 0 ? `${drone.stock} in stock` : "Backorder"}
                    </span>
                  </div>

                  <h2 className="mt-2.5 text-lg font-bold text-slate-900">
                    <Link href={`/drones/${drone.slug}`} className="hover:text-sky-700">
                      {drone.name}
                    </Link>
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">{drone.tagline}</p>

                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-3 font-mono text-xs">
                    <div className="flex justify-between">
                      <dt className="text-slate-400">AUW</dt>
                      <dd className="font-semibold text-slate-800">{specs.weightGrams}g</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">FLIGHT</dt>
                      <dd className="font-semibold text-slate-800">{specs.flightTimeMins}m</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">RANGE</dt>
                      <dd className="font-semibold text-slate-800">{specs.rangeKm}km</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">PAYLOAD</dt>
                      <dd className="font-semibold text-slate-800">{specs.payloadGrams}g</dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex items-center justify-between gap-2 pt-1">
                    <span className="font-mono text-xl font-bold text-slate-900">
                      ${drone.price.toFixed(0)}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/drones/${drone.slug}`}
                        className="rounded border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:border-slate-900"
                      >
                        Inspect 3D
                      </Link>
                      <AddToCartButton
                        disabled={drone.stock <= 0}
                        label="Add"
                        className="px-3 py-2 text-xs"
                        item={{
                          key: `drone-${drone.id}`,
                          itemType: "DRONE",
                          droneId: drone.id,
                          slug: drone.slug,
                          name: drone.name,
                          unitPrice: drone.price,
                          quantity: 1,
                          posterUrl: drone.posterUrl,
                          assemblyOption: "RTF Bench-Tested",
                        }}
                      />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
