"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Layers,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Share2,
  Save,
  ShoppingBag,
  Fan,
  Compass,
  Grid3x3,
  RotateCw,
  Sun,
  ChevronDown,
} from "lucide-react";
import { LazyBuilderCanvas } from "@/components/3d/LazyBuilderCanvas";
import type { BuilderCameraPreset } from "@/components/3d/BuilderCanvas";
import {
  evaluateBuildTelemetry,
  parseCompatibility,
} from "@/lib/telemetry/engine";
import { useCart } from "@/context/CartContext";
import type { ComponentType } from "@/types/domain";

export interface BuilderComponentRecord {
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

const STEPS: Array<{
  step: number;
  type: ComponentType;
  label: string;
  short: string;
  qtyMultiplier: number;
  camera: BuilderCameraPreset;
}> = [
  { step: 1, type: "FRAME", label: "Frame", short: "Frame", qtyMultiplier: 1, camera: "overview" },
  { step: 2, type: "MOTOR", label: "Motors (x4)", short: "Motors", qtyMultiplier: 4, camera: "propulsion" },
  { step: 3, type: "PROPELLER", label: "Props (x4)", short: "Props", qtyMultiplier: 4, camera: "propulsion" },
  { step: 4, type: "FC_ESC_STACK", label: "FC / ESC Stack", short: "Stack", qtyMultiplier: 1, camera: "stack" },
  { step: 5, type: "CAMERA_GIMBAL", label: "Optics", short: "Cam", qtyMultiplier: 1, camera: "camera" },
  { step: 6, type: "VTX_RECEIVER", label: "VTX & RX", short: "VTX", qtyMultiplier: 1, camera: "overview" },
  { step: 7, type: "BATTERY", label: "Battery Pack", short: "Pack", qtyMultiplier: 1, camera: "battery" },
];

const ASSEMBLY_SURCHARGE = 89;

export function DroneBuilderClient({
  allComponents,
  initialSelection,
  initialBuildName,
}: {
  allComponents: BuilderComponentRecord[];
  initialSelection: Record<ComponentType, number>;
  initialBuildName?: string;
}) {
  const router = useRouter();
  const { addItem } = useCart();

  const grouped = useMemo(() => {
    const map: Record<ComponentType, BuilderComponentRecord[]> = {
      FRAME: [],
      MOTOR: [],
      PROPELLER: [],
      FC_ESC_STACK: [],
      CAMERA_GIMBAL: [],
      VTX_RECEIVER: [],
      BATTERY: [],
    };
    for (const c of allComponents) {
      map[c.type].push(c);
    }
    return map;
  }, [allComponents]);

  const byId = useMemo(
    () => new Map(allComponents.map((c) => [c.id, c])),
    [allComponents]
  );

  const [selectedIds, setSelectedIds] =
    useState<Record<ComponentType, number>>(initialSelection);
  const [activeTab, setActiveTab] = useState<ComponentType>("FRAME");
  const [exploded, setExploded] = useState(false);
  const [spinProps, setSpinProps] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [lightingMode, setLightingMode] = useState<"studio" | "rim">("studio");
  const [cameraPreset, setCameraPreset] =
    useState<BuilderCameraPreset>("overview");
  const [hoveredType, setHoveredType] = useState<ComponentType | null>(null);
  const [buildName, setBuildName] = useState(
    initialBuildName || "Apex X5 Custom Spec"
  );
  const [assemblyOption, setAssemblyOption] = useState<
    "Pre-Assembled & Bench-Tested" | "DIY Kit"
  >("Pre-Assembled & Bench-Tested");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [issuesOpen, setIssuesOpen] = useState(false);

  const selectedParts = useMemo(() => {
    const get = (t: ComponentType) =>
      byId.get(selectedIds[t]) ?? grouped[t][0] ?? null;
    return {
      frame: get("FRAME"),
      motor: get("MOTOR"),
      propeller: get("PROPELLER"),
      stack: get("FC_ESC_STACK"),
      camera: get("CAMERA_GIMBAL"),
      vtx: get("VTX_RECEIVER"),
      battery: get("BATTERY"),
    };
  }, [byId, grouped, selectedIds]);

  const telemetry = useMemo(() => {
    const toInput = (c: BuilderComponentRecord | null) =>
      c
        ? {
            id: c.id,
            name: c.name,
            type: c.type,
            price: c.price,
            weightGrams: c.weightGrams,
            compatibility: parseCompatibility(c.compatibilityJson),
          }
        : null;

    return evaluateBuildTelemetry({
      frame: toInput(selectedParts.frame),
      motor: toInput(selectedParts.motor),
      propeller: toInput(selectedParts.propeller),
      stack: toInput(selectedParts.stack),
      camera: toInput(selectedParts.camera),
      vtx: toInput(selectedParts.vtx),
      battery: toInput(selectedParts.battery),
    });
  }, [selectedParts]);

  function checkOptionCompatibility(
    candidate: BuilderComponentRecord
  ): string | null {
    const testMap = { ...selectedParts };
    const slotKey: Record<ComponentType, keyof typeof testMap> = {
      FRAME: "frame",
      MOTOR: "motor",
      PROPELLER: "propeller",
      FC_ESC_STACK: "stack",
      CAMERA_GIMBAL: "camera",
      VTX_RECEIVER: "vtx",
      BATTERY: "battery",
    };
    testMap[slotKey[candidate.type]] = candidate;

    const toIn = (c: BuilderComponentRecord | null) =>
      c
        ? {
            id: c.id,
            name: c.name,
            type: c.type,
            price: c.price,
            weightGrams: c.weightGrams,
            compatibility: parseCompatibility(c.compatibilityJson),
          }
        : null;

    const res = evaluateBuildTelemetry({
      frame: toIn(testMap.frame),
      motor: toIn(testMap.motor),
      propeller: toIn(testMap.propeller),
      stack: toIn(testMap.stack),
      camera: toIn(testMap.camera),
      vtx: toIn(testMap.vtx),
      battery: toIn(testMap.battery),
    });

    const err = res.issues.find(
      (i) => i.severity === "ERROR" && i.involvedTypes.includes(candidate.type)
    );
    return err ? err.title : null;
  }

  function handleSelectPart(comp: BuilderComponentRecord) {
    setSelectedIds((prev) => ({ ...prev, [comp.type]: comp.id }));
    setSaveMessage(null);
  }

  function getShareUrl() {
    const params = new URLSearchParams({
      name: buildName,
      frameId: String(selectedParts.frame?.id ?? ""),
      motorId: String(selectedParts.motor?.id ?? ""),
      propellerId: String(selectedParts.propeller?.id ?? ""),
      stackId: String(selectedParts.stack?.id ?? ""),
      cameraId: String(selectedParts.camera?.id ?? ""),
      vtxId: String(selectedParts.vtx?.id ?? ""),
      batteryId: String(selectedParts.battery?.id ?? ""),
    });
    return `${window.location.origin}/builder?${params.toString()}`;
  }

  async function handleCopyShare() {
    try {
      await navigator.clipboard.writeText(getShareUrl());
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleSaveBuild(): Promise<number | undefined> {
    if (
      !selectedParts.frame ||
      !selectedParts.motor ||
      !selectedParts.propeller ||
      !selectedParts.stack ||
      !selectedParts.camera ||
      !selectedParts.vtx ||
      !selectedParts.battery
    ) {
      return undefined;
    }

    const res = await fetch("/api/builds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: buildName || "Custom Telemetry Build",
        frameId: selectedParts.frame.id,
        motorId: selectedParts.motor.id,
        propellerId: selectedParts.propeller.id,
        stackId: selectedParts.stack.id,
        cameraId: selectedParts.camera.id,
        vtxId: selectedParts.vtx.id,
        batteryId: selectedParts.battery.id,
      }),
    });

    const data = (await res.json()) as {
      build?: { id: number };
      error?: string;
    };
    if (res.ok && data.build) {
      setSaveMessage(`Saved build #${data.build.id}`);
      return data.build.id;
    }
    setSaveMessage(data.error || "Unable to save build");
    return undefined;
  }

  async function handleOrderBuild() {
    if (
      !selectedParts.frame ||
      !selectedParts.motor ||
      !selectedParts.propeller ||
      !selectedParts.stack ||
      !selectedParts.camera ||
      !selectedParts.vtx ||
      !selectedParts.battery
    ) {
      return;
    }

    const savedId = await handleSaveBuild();
    const unitPrice = Number(
      (
        telemetry.totalPrice +
        (assemblyOption === "Pre-Assembled & Bench-Tested"
          ? ASSEMBLY_SURCHARGE
          : 0)
      ).toFixed(2)
    );

    addItem({
      key: `custom-${selectedParts.frame.id}-${selectedParts.motor.id}-${selectedParts.propeller.id}-${selectedParts.stack.id}-${selectedParts.battery.id}-${assemblyOption}`,
      itemType: "CUSTOM_BUILD",
      customBuildId: savedId,
      buildName: buildName || "Custom Telemetry Build",
      assemblyOption,
      unitPrice,
      quantity: 1,
      summaryText: `${selectedParts.frame.name} · ${selectedParts.motor.name} · ${telemetry.totalWeightGrams}g AUW · ${telemetry.thrustToWeightRatio}:1 TWR`,
      componentIds: {
        frameId: selectedParts.frame.id,
        motorId: selectedParts.motor.id,
        propellerId: selectedParts.propeller.id,
        stackId: selectedParts.stack.id,
        cameraId: selectedParts.camera.id,
        vtxId: selectedParts.vtx.id,
        batteryId: selectedParts.battery.id,
      },
    });
    router.push("/cart");
  }

  const activeStepMeta = STEPS.find((s) => s.type === activeTab)!;
  const activeOptions = grouped[activeTab] || [];

  const finalOrderPrice = Number(
    (
      telemetry.totalPrice +
      (assemblyOption === "Pre-Assembled & Bench-Tested" ? ASSEMBLY_SURCHARGE : 0)
    ).toFixed(2)
  );

  const errorCount = telemetry.issues.filter((i) => i.severity === "ERROR").length;
  const warnCount = telemetry.issues.filter((i) => i.severity === "WARNING").length;

  return (
    <div className="mx-auto max-w-[1520px] px-4 py-4 sm:px-6 lg:flex lg:h-[calc(100vh-4.25rem)] lg:flex-col lg:overflow-hidden lg:px-8">
      {/* Compact Workstation Header + Unified Live Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <div className="flex items-center gap-4">
          <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            3D Custom Configurator
          </h1>

          {/* Inline Validation Pill */}
          <button
            type="button"
            onClick={() => setIssuesOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              errorCount > 0
                ? "bg-rose-100 text-rose-800 hover:bg-rose-200"
                : warnCount > 0
                ? "bg-amber-100 text-amber-900 hover:bg-amber-200"
                : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {errorCount > 0 ? (
              <AlertOctagon className="h-3.5 w-3.5" />
            ) : warnCount > 0 ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>
              {errorCount > 0
                ? `${errorCount} Compatibility Conflict${errorCount > 1 ? "s" : ""}`
                : warnCount > 0
                ? `${warnCount} Engineering Note${warnCount > 1 ? "s" : ""}`
                : "Flight Spec Verified"}
            </span>
            {telemetry.issues.length > 0 && (
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  issuesOpen ? "rotate-180" : ""
                }`}
              />
            )}
          </button>
        </div>

        {/* Clean Telemetry Readouts + Actions */}
        <div className="flex flex-wrap items-center gap-5">
          <dl className="hidden xl:flex items-center gap-6 rounded-md border border-slate-200 bg-white px-4 py-1.5 text-xs">
            <div>
              <dt className="text-[10px] text-slate-400">AUW</dt>
              <dd className="font-mono font-bold text-slate-900">
                {telemetry.totalWeightGrams}g
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Thrust</dt>
              <dd className="font-mono font-bold text-slate-900">
                {telemetry.estimatedThrustGrams}g
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Ratio</dt>
              <dd
                className={`font-mono font-bold ${
                  telemetry.thrustToWeightRatio < 1.8
                    ? "text-rose-600"
                    : "text-amber-600"
                }`}
              >
                {telemetry.thrustToWeightRatio}:1
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Flight</dt>
              <dd className="font-mono font-bold text-sky-700">
                {telemetry.estimatedFlightMins}m
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Parts</dt>
              <dd className="font-mono font-bold text-emerald-700">
                ${telemetry.totalPrice.toFixed(2)}
              </dd>
            </div>
          </dl>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-900"
            >
              <Share2 className="h-3.5 w-3.5" />
              {shareCopied ? "Copied" : "Share"}
            </button>
            <button
              type="button"
              onClick={handleSaveBuild}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-900"
            >
              <Save className="h-3.5 w-3.5" />
              Save
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Compatibility Alerts Drawer (only shown when toggled or when errors exist) */}
      {(issuesOpen || errorCount > 0) && telemetry.issues.length > 0 && (
        <div className="mb-3 grid gap-2 rounded-md border border-slate-200 bg-white p-3 sm:grid-cols-2">
          {telemetry.issues.map((issue) => (
            <div
              key={issue.code}
              className={`flex items-start gap-2 rounded p-2 text-xs ${
                issue.severity === "ERROR"
                  ? "bg-rose-50 text-rose-900"
                  : "bg-amber-50 text-amber-900"
              }`}
            >
              {issue.severity === "ERROR" ? (
                <AlertOctagon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
              ) : (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              )}
              <div>
                <p className="font-bold">{issue.title}</p>
                <p className="opacity-85">{issue.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Split-Screen Studio */}
      <div className="grid min-h-0 flex-1 gap-5 lg:grid-cols-12">
        {/* Left/Center 3D Viewport (8 cols) */}
        <div className="relative h-[460px] overflow-hidden rounded-xl border border-slate-200 shadow-sm lg:col-span-8 lg:h-full">
          {/* Top-Right Camera Angle Selector */}
          <div className="absolute right-3 top-3 z-20 flex flex-wrap items-center gap-1 rounded-full border border-slate-300/80 bg-white/85 p-1 backdrop-blur-md">
            {(
              [
                ["overview", "Iso"],
                ["stack", "Stack"],
                ["propulsion", "Motor"],
                ["camera", "Cam"],
                ["battery", "Pack"],
              ] as Array<[BuilderCameraPreset, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCameraPreset(key)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  cameraPreset === key
                    ? "bg-slate-900 font-semibold text-white"
                    : "text-slate-700 hover:bg-slate-200/70"
                }`}
              >
                <Compass className="h-3 w-3" />
                {label}
              </button>
            ))}
          </div>

          {/* Mobile/Tablet Compact Telemetry Pill */}
          <div className="absolute left-3 top-3 z-20 flex items-center gap-3 rounded-full border border-slate-300/80 bg-white/85 px-3 py-1 font-mono text-[11px] text-slate-800 backdrop-blur-md xl:hidden">
            <span>{telemetry.totalWeightGrams}g</span>
            <span className="font-bold text-amber-600">
              {telemetry.thrustToWeightRatio}:1
            </span>
            <span className="text-sky-700">{telemetry.estimatedFlightMins}m</span>
          </div>

          <LazyBuilderCanvas
            urls={{
              frameUrl: selectedParts.frame?.glbUrl || "/models/frame-5inch.glb",
              motorUrl: selectedParts.motor?.glbUrl || "/models/motor-2306.glb",
              propUrl: selectedParts.propeller?.glbUrl || "/models/prop-5inch.glb",
              stackUrl: selectedParts.stack?.glbUrl || "/models/stack-30mm.glb",
              cameraUrl: selectedParts.camera?.glbUrl || "/models/cam-hd.glb",
              vtxUrl: selectedParts.vtx?.glbUrl || "/models/vtx-digital.glb",
              batteryUrl: selectedParts.battery?.glbUrl || "/models/battery-6s.glb",
            }}
            exploded={exploded}
            cameraPreset={cameraPreset}
            hoveredType={hoveredType}
            spinProps={spinProps}
            wireframe={wireframe}
            autoRotate={autoRotate}
            lightingMode={lightingMode}
            posterFallbackUrl={
              selectedParts.frame?.posterUrl || "/posters/frame-5inch.png"
            }
          />

          {/* Centered Floating Glass Dock for 3D Studio Controls */}
          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-slate-300/90 bg-white/90 p-1 shadow-md backdrop-blur-md">
            <button
              type="button"
              onClick={() => setExploded((v) => !v)}
              aria-pressed={exploded}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] transition-colors ${
                exploded
                  ? "bg-amber-500 font-bold text-slate-950"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              {exploded ? "Exploded" : "Explode"}
            </button>
            <button
              type="button"
              onClick={() => setSpinProps((v) => !v)}
              aria-pressed={spinProps}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] transition-colors ${
                spinProps
                  ? "bg-sky-600 font-semibold text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Fan className="h-3.5 w-3.5" />
              Spin
            </button>
            <button
              type="button"
              onClick={() => setWireframe((v) => !v)}
              aria-pressed={wireframe}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                wireframe
                  ? "bg-slate-900 font-semibold text-emerald-400"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Grid3x3 className="h-3.5 w-3.5" />
              CAD
            </button>
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              aria-pressed={autoRotate}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                autoRotate
                  ? "bg-slate-900 font-semibold text-amber-400"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              Orbit
            </button>
            <button
              type="button"
              onClick={() =>
                setLightingMode((m) => (m === "studio" ? "rim" : "studio"))
              }
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-mono text-[11px] text-slate-700 hover:bg-slate-100"
            >
              <Sun className="h-3.5 w-3.5 text-amber-500" />
              {lightingMode === "studio" ? "Light" : "Dark"}
            </button>
          </div>
        </div>

        {/* Right Panel: Structured Component Selector + Pinned Order Dock (4 cols) */}
        <div className="flex min-h-0 flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-4 lg:h-full">
          {/* Single-Row 7-Step Progress Rail */}
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 p-1.5">
            {STEPS.map((s) => {
              const active = activeTab === s.type;
              return (
                <button
                  key={s.type}
                  type="button"
                  onMouseEnter={() => setHoveredType(s.type)}
                  onMouseLeave={() => setHoveredType(null)}
                  onClick={() => {
                    setActiveTab(s.type);
                    setCameraPreset(s.camera);
                  }}
                  className={`rounded-md py-1.5 text-center transition-colors ${
                    active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  <span
                    className={`block font-mono text-[10px] ${
                      active ? "text-amber-400 font-bold" : "text-slate-400"
                    }`}
                  >
                    {s.step}
                  </span>
                  <span className="block truncate px-0.5 text-[11px] font-semibold">
                    {s.short}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Step Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
            <h2 className="font-display text-sm font-bold text-slate-900">
              {activeStepMeta.step}. {activeStepMeta.label}
            </h2>
            <span className="font-mono text-[11px] text-slate-500">
              Qty ×{activeStepMeta.qtyMultiplier}
            </span>
          </div>

          {/* Scrollable Component Cards */}
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3">
            {activeOptions.map((opt) => {
              const isSelected = selectedIds[activeTab] === opt.id;
              const conflictMsg = checkOptionCompatibility(opt);
              const specs = JSON.parse(opt.specsJson) as Record<
                string,
                string | number
              >;

              return (
                <button
                  key={opt.id}
                  type="button"
                  onMouseEnter={() => setHoveredType(opt.type)}
                  onMouseLeave={() => setHoveredType(null)}
                  onClick={() => handleSelectPart(opt)}
                  className={`w-full rounded-lg border p-2.5 text-left transition-all ${
                    isSelected
                      ? "border-sky-600 bg-sky-50/70 ring-1 ring-sky-600"
                      : conflictMsg
                      ? "border-rose-200 bg-rose-50/40 hover:border-rose-400"
                      : "border-slate-200 bg-white hover:border-slate-400"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={opt.posterUrl}
                      alt={opt.name}
                      className="h-12 w-[76px] shrink-0 rounded border border-slate-200 bg-slate-100 object-contain"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 leading-snug">
                          {opt.name}
                        </span>
                        <span className="shrink-0 font-mono text-xs font-bold text-slate-900">
                          ${(opt.price * activeStepMeta.qtyMultiplier).toFixed(2)}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 font-mono text-[10px] text-slate-500">
                        <span>{opt.weightGrams * activeStepMeta.qtyMultiplier}g</span>
                        {Object.entries(specs)
                          .slice(0, 2)
                          .map(([k, v]) => (
                            <span key={k}>
                              {k}: {String(v)}
                            </span>
                          ))}
                      </div>
                    </div>
                  </div>

                  {conflictMsg && (
                    <p className="mt-1.5 font-mono text-[10px] font-semibold text-rose-700">
                      Conflict: {conflictMsg}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Pinned Bottom Build & Checkout Dock */}
          <div className="border-t border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                aria-label="Build name"
                type="text"
                value={buildName}
                onChange={(e) => setBuildName(e.target.value)}
                className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-sky-600 focus:outline-none"
              />
              <div className="flex rounded-md border border-slate-300 bg-white p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    setAssemblyOption("Pre-Assembled & Bench-Tested")
                  }
                  className={`rounded px-2 py-1 font-semibold transition-colors ${
                    assemblyOption === "Pre-Assembled & Bench-Tested"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600"
                  }`}
                >
                  RTF +$89
                </button>
                <button
                  type="button"
                  onClick={() => setAssemblyOption("DIY Kit")}
                  className={`rounded px-2 py-1 font-semibold transition-colors ${
                    assemblyOption === "DIY Kit"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600"
                  }`}
                >
                  DIY $0
                </button>
              </div>
            </div>

            {saveMessage && (
              <p className="rounded bg-emerald-50 px-2.5 py-1 font-mono text-[11px] text-emerald-800">
                {saveMessage}
              </p>
            )}

            <button
              type="button"
              disabled={!telemetry.isValid}
              onClick={handleOrderBuild}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4" />
              {telemetry.isValid
                ? `Order Custom Build — $${finalOrderPrice.toFixed(2)}`
                : "Resolve Conflicts to Order"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
