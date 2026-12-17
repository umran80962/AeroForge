"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShoppingBag,
  User,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { AeroForgeLogo, IconAdvisorMark } from "@/components/brand/AeroForgeBrand";
import { useCart } from "@/context/CartContext";
import type { UserRole } from "@/types/domain";

interface SiteHeaderProps {
  user: { id: number; name: string; email: string; role: UserRole } | null;
  onOpenAdvisor: () => void;
}

const NAV_LINKS = [
  { href: "/drones", label: "RTF Drones" },
  { href: "/components", label: "Components" },
  { href: "/builder", label: "3D Builder" },
  { href: "/advisor", label: "AI Advisor" },
  { href: "/contact", label: "Support" },
];

export function SiteHeader({ user, onOpenAdvisor }: SiteHeaderProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { totalItems } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navLinks = isHome ? NAV_LINKS.filter((link) => link.href !== "/advisor") : NAV_LINKS;

  return (
    <header className={isHome ? "landing-nav absolute inset-x-0 top-0 z-50 bg-transparent" : "sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm"}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className={`flex items-center gap-2.5 transition-opacity hover:opacity-85 ${isHome ? "landing-nav-link" : "text-slate-900"}`}
          >
            <AeroForgeLogo className="h-8 w-8" />
            <span className="text-base font-bold tracking-tight">
              AEROFORGE
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(link.href + "/");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-2 text-sm font-medium transition-colors ${isHome ? "landing-nav-link" : `rounded ${active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {!isHome && <button
            type="button"
            onClick={onOpenAdvisor}
            className="hidden sm:inline-flex items-center gap-1.5 rounded border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-100"
          >
            <IconAdvisorMark className="h-3.5 w-3.5" />
            Ask AI Engineer
          </button>}

          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 rounded border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}

          <Link
            href={user ? "/account" : "/login"}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-colors ${isHome ? "landing-nav-link" : "rounded border border-slate-200 text-slate-700 hover:bg-slate-100"}`}
          >
            <User className="h-4 w-4" />
            <span className="hidden sm:inline">
              {user ? user.name.split(" ")[0] : "Sign In"}
            </span>
          </Link>

          <Link
            href="/cart"
            aria-label={`Cart with ${totalItems} items`}
            className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold transition-colors ${isHome ? "landing-nav-link" : "rounded bg-slate-900 text-white hover:bg-slate-800"}`}
          >
            <ShoppingBag className={`h-4 w-4 ${isHome ? "text-white" : "text-amber-400"}`} />
            <span className="font-mono text-xs">{totalItems}</span>
          </Link>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
            className={`inline-flex items-center justify-center rounded p-2 md:hidden ${isHome ? "landing-nav-link" : "text-slate-700 hover:bg-slate-100"}`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className={`px-4 py-3 md:hidden ${isHome ? "bg-transparent" : "border-t border-slate-200 bg-white"}`}
        >
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-2 text-sm font-medium ${isHome ? "landing-nav-link" : "rounded text-slate-700 hover:bg-slate-100"}`}
              >
                {link.label}
              </Link>
            ))}
            {!isHome && <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdvisor();
              }}
              className="mt-1 flex items-center gap-2 rounded bg-sky-50 px-3 py-2 text-left text-sm font-semibold text-sky-800"
            >
              <IconAdvisorMark className="h-4 w-4" />
              Ask AI Drone Advisor
            </button>}
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900"
              >
                Admin Control Panel
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
