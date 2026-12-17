import Link from "next/link";
import { AeroForgeLogo } from "@/components/brand/AeroForgeBrand";

export function SiteFooter({ blended = false }: { blended?: boolean }) {
  return (
    <footer className={`site-footer ${blended ? "site-footer-blended" : "border-t border-slate-200 bg-slate-950"} text-slate-300`}>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2.5 text-white">
            <AeroForgeLogo className="h-7 w-7" light />
            <span className="font-bold tracking-tight">AEROFORGE</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Precision carbon airframes, bench-tuned RTF multirotors, and live
            3D telemetry engineering for pilots and commercial crews.
          </p>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Platforms
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/drones?category=FPV_FREESTYLE" className="hover:text-white">
                FPV Freestyle
              </Link>
            </li>
            <li>
              <Link href="/drones?category=CINEMATIC_CAMERA" className="hover:text-white">
                Cinematic Camera
              </Link>
            </li>
            <li>
              <Link href="/drones?category=LONG_RANGE" className="hover:text-white">
                Long Range
              </Link>
            </li>
            <li>
              <Link href="/drones?category=AGRICULTURE_INDUSTRIAL" className="hover:text-white">
                Agriculture & Industrial
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Engineering Tools
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/builder" className="hover:text-white">
                3D Custom Configurator
              </Link>
            </li>
            <li>
              <Link href="/components" className="hover:text-white">
                Modular Components
              </Link>
            </li>
            {!blended && (
              <li>
                <Link href="/advisor" className="hover:text-white">
                  AI Drone Advisor
                </Link>
              </li>
            )}
            <li>
              <Link href="/contact" className="hover:text-white">
                Order Lookup & Support
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Test Bench & Dispatch
          </h2>
          <p className="mt-3 font-mono text-xs text-slate-400">
            420 Hangar Way, Seattle, WA 98108
            <br />
            support@aeroforge.io
            <br />
            Every RTF & custom build includes Blackbox PID verification.
          </p>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center font-mono text-xs text-slate-500">
        © 2026 AeroForge Aerospace Systems · Precision Multirotor Engineering
      </div>
    </footer>
  );
}
