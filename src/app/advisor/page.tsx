import { AdvisorChatPanel } from "@/components/advisor/AdvisorChatPanel";

export const metadata = {
  title: "AI Drone Advisor",
  description:
    "Interactive AI propulsion and airframe advisor backed by live AeroForge SQLite inventory and compatibility rules.",
};

export default function AdvisorPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-5">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              AI Drone Advisor
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Ask technical powertrain questions or describe your budget and
              payload needs. Recommendations pull real stock from SQLite and
              launch directly in the 3D Configurator.
            </p>
          </div>

          <div className="rounded-md border border-slate-200 bg-white p-4 space-y-3">
            <h2 className="font-mono text-xs font-bold uppercase text-slate-700">
              Quick Engineering Reference
            </h2>
            <div className="space-y-2.5 text-xs text-slate-600">
              <div>
                <p className="font-bold text-slate-900">Sub-250g Class</p>
                <p>
                  Keeps total takeoff mass under 250g using 3.5&quot;–4&quot; frames
                  and 4S 850mAh packs.
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900">4S vs 6S Powertrains</p>
                <p>
                  6S (22.2V) lowers amp draw and battery sag on 1750–1950KV 5&quot;
                  motors; 4S suits micro cinewhoops.
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900">Thrust-to-Weight Target</p>
                <p>
                  Aim for 3.5:1 for long-range cinema, 5.5:1+ for freestyle, and
                  7.0:1+ for racing.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <AdvisorChatPanel />
        </div>
      </div>
    </div>
  );
}
