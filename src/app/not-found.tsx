import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-mono text-sm font-semibold text-amber-600">404</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">
        Telemetry Target Missing
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        The requested drone SKU, component, or page does not exist in our
        current flight registry.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link
          href="/drones"
          className="rounded bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
        >
          Browse RTF Drones
        </Link>
        <Link
          href="/builder"
          className="rounded border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800"
        >
          Launch 3D Builder
        </Link>
      </div>
    </div>
  );
}
