import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft, Wrench } from "lucide-react";
import { db, components } from "@/db";
import { LazyModelViewer } from "@/components/3d/LazyModelViewer";
import { AddToCartButton } from "@/components/store/AddToCartButton";
import type { Hotspot3D } from "@/types/domain";

export const dynamic = "force-dynamic";

const BUILDER_PARAM_KEY: Record<string, string> = {
  FRAME: "frameId",
  MOTOR: "motorId",
  PROPELLER: "propellerId",
  FC_ESC_STACK: "stackId",
  CAMERA_GIMBAL: "cameraId",
  VTX_RECEIVER: "vtxId",
  BATTERY: "batteryId",
};

export default async function ComponentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const comp = db
    .select()
    .from(components)
    .where(eq(components.slug, slug))
    .get();
  if (!comp) notFound();

  const specs = JSON.parse(comp.specsJson) as Record<string, unknown>;
  const compatibility = JSON.parse(comp.compatibilityJson) as Record<
    string,
    unknown
  >;
  const hotspots = JSON.parse(comp.hotspotsJson) as Hotspot3D[];
  const builderParam = BUILDER_PARAM_KEY[comp.type] || "frameId";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/components"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Components
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LazyModelViewer
            glbUrl={comp.glbUrl}
            posterUrl={comp.posterUrl}
            alt={comp.name}
            hotspots={hotspots}
            presets={[
              { id: "iso", label: "3/4 View", orbit: "45deg 62deg 0.24m", target: "0m 0.01m 0m" },
              { id: "top", label: "Top", orbit: "0deg 10deg 0.24m", target: "0m 0.01m 0m" },
              { id: "side", label: "Profile", orbit: "90deg 78deg 0.22m", target: "0m 0.01m 0m" },
            ]}
            heightClass="h-[380px] sm:h-[460px]"
          />
        </div>

        <div className="lg:col-span-5">
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="rounded bg-slate-900 px-2.5 py-0.5 text-amber-400">
              {comp.type.replace("_", " ")}
            </span>
            <span className="text-slate-500">{comp.weightGrams}g MASS</span>
            <span className="font-semibold text-emerald-700">
              {comp.stock} IN STOCK
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {comp.name}
          </h1>

          <div className="mt-4 font-mono text-3xl font-bold text-slate-900">
            ${comp.price.toFixed(2)}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <AddToCartButton
              disabled={comp.stock <= 0}
              label={comp.stock > 0 ? "Add Part to Cart" : "Out of Stock"}
              className="flex-1 py-3"
              item={{
                key: `comp-${comp.id}`,
                itemType: "COMPONENT",
                componentId: comp.id,
                slug: comp.slug,
                name: comp.name,
                unitPrice: comp.price,
                quantity: 1,
                posterUrl: comp.posterUrl,
                assemblyOption: "Spare Part",
              }}
            />
            <Link
              href={`/builder?${builderParam}=${comp.id}`}
              className="inline-flex items-center justify-center gap-2 rounded border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:border-slate-900"
            >
              <Wrench className="h-4 w-4 text-sky-600" />
              Use in 3D Builder
            </Link>
          </div>

          <div className="mt-8 overflow-hidden rounded-md border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-xs font-bold text-slate-700">
              ENGINEERING SPECIFICATIONS
            </div>
            <dl className="divide-y divide-slate-100 text-sm">
              {Object.entries(specs).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="capitalize text-slate-500">{k}</dt>
                  <dd className="font-mono text-xs font-semibold text-slate-900">
                    {Array.isArray(v) ? v.join(", ") : String(v)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-5 overflow-hidden rounded-md border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-xs font-bold text-slate-700">
              COMPATIBILITY RULESET
            </div>
            <dl className="divide-y divide-slate-100 text-sm">
              {Object.entries(compatibility).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-mono text-xs font-semibold text-sky-800">
                    {Array.isArray(v) ? v.join(" / ") : String(v)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
