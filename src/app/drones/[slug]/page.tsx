import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, asc } from "drizzle-orm";
import { ArrowLeft, Wrench, ShieldCheck } from "lucide-react";
import { db, drones, components } from "@/db";
import { LazyModelViewer } from "@/components/3d/LazyModelViewer";
import { AddToCartButton } from "@/components/store/AddToCartButton";
import type { DroneSpecs, Hotspot3D } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function DroneDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const drone = db.select().from(drones).where(eq(drones.slug, slug)).get();
  if (!drone) notFound();

  const specs = JSON.parse(drone.specsJson) as DroneSpecs;
  const hotspots = JSON.parse(drone.hotspotsJson) as Hotspot3D[];

  // Cross-link compatible spare parts from SQLite components
  const allParts = db.select().from(components).orderBy(asc(components.id)).all();
  const spareParts = allParts
    .filter((c) => {
      if (drone.category === "LONG_RANGE") {
        return c.slug.includes("lr") || c.slug.includes("7040") || c.slug.includes("liion") || c.slug.includes("o3");
      }
      if (drone.category === "MICRO_TINYWHOOP" || drone.slug.includes("cinewhoop")) {
        return c.slug.includes("2004") || c.slug.includes("3520") || c.slug.includes("850") || c.slug.includes("35a");
      }
      return c.slug.includes("apex") || c.slug.includes("2306") || c.slug.includes("5143") || c.slug.includes("1300-130c");
    })
    .slice(0, 4);

  const specRows = [
    { label: "Max Airspeed", value: `${specs.maxSpeedKmh} km/h` },
    { label: "Hover / Cruise Time", value: `${specs.flightTimeMins} mins` },
    { label: "Control & Video Range", value: `${specs.rangeKm} km` },
    { label: "All-Up Weight (AUW)", value: `${specs.weightGrams} g` },
    { label: "Max Payload", value: `${specs.payloadGrams} g` },
    { label: "Wheelbase", value: `${specs.wheelbaseMm} mm` },
    { label: "Camera / Sensor", value: specs.cameraResolution },
    { label: "Battery Spec", value: specs.batteryConfig },
    { label: "Radio & Video Link", value: specs.protocol },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/drones"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to RTF Drones
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        {/* Interactive 3D Viewport */}
        <div className="lg:col-span-7">
          <LazyModelViewer
            glbUrl={drone.glbUrl}
            posterUrl={drone.posterUrl}
            alt={drone.name}
            hotspots={hotspots}
            heightClass="h-[400px] sm:h-[500px]"
          />

          {hotspots.length > 0 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {hotspots.map((hs, i) => (
                <div
                  key={hs.id}
                  className="rounded-md border border-slate-200 bg-white p-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 font-mono text-[11px] font-bold text-amber-400">
                      {i + 1}
                    </span>
                    <h2 className="text-xs font-bold text-slate-900">
                      {hs.label}
                    </h2>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{hs.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Product Summary + Telemetry Spec Table */}
        <div className="lg:col-span-5">
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="rounded bg-slate-900 px-2.5 py-0.5 text-amber-400">
              {drone.category.replace("_", " ")}
            </span>
            <span
              className={
                drone.stock > 0
                  ? "font-semibold text-emerald-700"
                  : "font-semibold text-rose-600"
              }
            >
              {drone.stock > 0
                ? `${drone.stock} Units Ready to Dispatch`
                : "Currently Out of Stock"}
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {drone.name}
          </h1>
          <p className="mt-1.5 text-sm font-medium text-slate-600">
            {drone.tagline}
          </p>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="font-mono text-3xl font-bold text-slate-900">
              ${drone.price.toFixed(2)}
            </span>
            <span className="font-mono text-xs text-slate-500">
              RTF BENCH-TESTED & TUNED
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-700">
            {drone.description}
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <AddToCartButton
              disabled={drone.stock <= 0}
              label={drone.stock > 0 ? "Add RTF Drone to Cart" : "Out of Stock"}
              className="flex-1 py-3"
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
            <Link
              href="/builder"
              className="inline-flex items-center justify-center gap-2 rounded border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:border-slate-900"
            >
              <Wrench className="h-4 w-4 text-sky-600" />
              Customize Build
            </Link>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Includes hover test log, PID blackbox tune backup, and 1-year
              airframe crash replacement credit.
            </span>
          </div>

          {/* Technical Specification Table */}
          <div className="mt-8 overflow-hidden rounded-md border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-xs font-bold text-slate-700">
              AIRFRAME TELEMETRY SPECIFICATIONS
            </div>
            <dl className="divide-y divide-slate-100 text-sm">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-4 px-4 py-2.5"
                >
                  <dt className="text-slate-500">{row.label}</dt>
                  <dd className="text-right font-mono text-xs font-semibold text-slate-900">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Compatible Spare Parts Cross-Links */}
      {spareParts.length > 0 && (
        <section className="mt-14 border-t border-slate-200 pt-10">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Compatible Spare Parts & Field Upgrades
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Verified components matching this platform class.
              </p>
            </div>
            <Link
              href="/components"
              className="text-sm font-semibold text-sky-700 hover:text-sky-800"
            >
              All spare parts
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {spareParts.map((part) => (
              <div
                key={part.id}
                className="flex flex-col justify-between rounded-md border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px] text-slate-500">
                    <span>{part.type.replace("_", " ")}</span>
                    <span>{part.weightGrams}g</span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                    <Link
                      href={`/components/${part.slug}`}
                      className="hover:text-sky-700"
                    >
                      {part.name}
                    </Link>
                  </h3>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-slate-900">
                    ${part.price.toFixed(2)}
                  </span>
                  <Link
                    href={`/components/${part.slug}`}
                    className="rounded border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-slate-900"
                  >
                    Inspect 3D
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
