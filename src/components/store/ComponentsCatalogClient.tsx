"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { ComponentType } from "@/types/domain";
import { AddToCartButton } from "./AddToCartButton";
import { InteractiveCardStage } from "./InteractiveCardStage";

export interface ComponentRow {
  id: number;
  slug: string;
  name: string;
  type: ComponentType;
  price: number;
  stock: number;
  weightGrams: number;
  specsJson: string;
  compatibilityJson: string;
  glbUrl: string;
  posterUrl: string;
}

const TYPES: Array<{ value: string; label: string }> = [
  { value: "ALL", label: "All Subsystems" },
  { value: "FRAME", label: "Frames" },
  { value: "MOTOR", label: "Motors" },
  { value: "PROPELLER", label: "Propellers" },
  { value: "FC_ESC_STACK", label: "FC / ESC Stacks" },
  { value: "CAMERA_GIMBAL", label: "Cameras & Gimbals" },
  { value: "VTX_RECEIVER", label: "VTX & Receivers" },
  { value: "BATTERY", label: "LiPo / Li-Ion Packs" },
];

export function ComponentsCatalogClient({
  initialComponents,
}: {
  initialComponents: ComponentRow[];
}) {
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return initialComponents.filter((c) => {
      if (typeFilter !== "ALL" && c.type !== typeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !c.name.toLowerCase().includes(q) &&
          !c.specsJson.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [initialComponents, typeFilter, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Modular Components & Spare Parts
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Every frame, motor, prop, stack, camera, VTX, and battery integrates
            directly into the 3D Configurator.
          </p>
        </div>
        <Link
          href="/builder"
          className="rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Open in 3D Builder
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTypeFilter(t.value)}
              className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                typeFilter === t.value
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search KV, 30.5mm, 6S..."
            aria-label="Search components"
            className="w-full rounded border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((part) => {
          const specs = JSON.parse(part.specsJson) as Record<string, string | number>;
          const specEntries = Object.entries(specs).slice(0, 3);
          return (
            <article
              key={part.id}
              className="flex flex-col overflow-hidden rounded-md border border-slate-200 bg-white"
            >
              <InteractiveCardStage
                cardKey={`comp-card-${part.id}`}
                href={`/components/${part.slug}`}
                glbUrl={part.glbUrl}
                posterUrl={part.posterUrl}
                alt={part.name}
              />
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-500">
                  <span>{part.type.replace("_", " ")}</span>
                  <span>{part.weightGrams}g</span>
                </div>
                <h2 className="mt-1.5 text-sm font-bold text-slate-900">
                  <Link href={`/components/${part.slug}`} className="hover:text-sky-700">
                    {part.name}
                  </Link>
                </h2>

                <dl className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 font-mono text-[11px]">
                  {specEntries.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2">
                      <dt className="text-slate-400 uppercase">{k}</dt>
                      <dd className="text-right font-semibold text-slate-700 truncate">
                        {String(v)}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-bold text-slate-900">
                    ${part.price.toFixed(2)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/components/${part.slug}`}
                      className="rounded border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-900"
                    >
                      3D
                    </Link>
                    <AddToCartButton
                      disabled={part.stock <= 0}
                      label="Add"
                      className="px-3 py-1.5 text-xs"
                      item={{
                        key: `comp-${part.id}`,
                        itemType: "COMPONENT",
                        componentId: part.id,
                        slug: part.slug,
                        name: part.name,
                        unitPrice: part.price,
                        quantity: 1,
                        posterUrl: part.posterUrl,
                        assemblyOption: "Spare Part",
                      }}
                    />
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
