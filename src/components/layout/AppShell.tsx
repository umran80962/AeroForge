"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { IconAdvisorMark } from "@/components/brand/AeroForgeBrand";
import { CartProvider } from "@/context/CartContext";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { AdvisorChatPanel } from "@/components/advisor/AdvisorChatPanel";
import type { UserRole } from "@/types/domain";

interface AppShellProps {
  user: { id: number; name: string; email: string; role: UserRole } | null;
  children: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const pathname = usePathname();
  const hideFloatingTrigger =
    pathname === "/" || pathname === "/builder" || pathname === "/advisor";

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col">
        <SiteHeader user={user} onOpenAdvisor={() => setAdvisorOpen(true)} />
        <main className="flex-1">{children}</main>
        <SiteFooter blended={pathname === "/"} />
      </div>

      {/* Floating AI Drone Advisor Trigger (hidden on the landing page and engineering tools) */}
      {!advisorOpen && !hideFloatingTrigger && (
        <button
          type="button"
          onClick={() => setAdvisorOpen(true)}
          aria-label="Open AI Drone Advisor"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-slate-800"
        >
          <IconAdvisorMark className="h-4 w-4 text-amber-400" />
          <span>AI Drone Advisor</span>
        </button>
      )}

      {/* Slide-Over AI Advisor Drawer */}
      {advisorOpen && pathname !== "/" && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="AI Drone Advisor Drawer"
        >
          <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <IconAdvisorMark className="h-4 w-4 text-amber-400" />
                <div>
                  <p className="text-sm font-bold">AeroForge AI Advisor</p>
                  <p className="text-[11px] text-slate-400">
                    Propulsion &amp; Compatibility Specialist
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close AI Advisor"
                onClick={() => setAdvisorOpen(false)}
                className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <AdvisorChatPanel
                compact
                onNavigate={() => setAdvisorOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </CartProvider>
  );
}
