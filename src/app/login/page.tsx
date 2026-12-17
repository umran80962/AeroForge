"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/account";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitCredentials(targetEmail: string, targetPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = (await res.json()) as {
        user?: { role: string };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      const dest =
        data.user?.role === "ADMIN" && nextUrl === "/account"
          ? "/admin"
          : nextUrl;
      router.push(dest);
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-slate-900">
          <Lock className="h-5 w-5 text-amber-500" />
          <h1 className="text-xl font-bold">Sign In to AeroForge</h1>
        </div>
        <p className="mt-1.5 text-sm text-slate-600">
          Access saved 3D drone configurations, order timelines, and support.
        </p>

        {error && (
          <div className="mt-4 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitCredentials(email, password);
          }}
          className="mt-5 space-y-4"
        >
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold text-slate-700"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-5">
          <p className="font-mono text-[11px] font-semibold text-slate-500">
            DEMO EVALUATION ACCOUNTS
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => submitCredentials("pilot@aeroforge.io", "AeroPilot2026!")}
              className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-slate-400"
            >
              <span className="block font-bold text-slate-900">Demo Pilot</span>
              <span className="font-mono text-[10px] text-slate-500">USER</span>
            </button>
            <button
              type="button"
              onClick={() => submitCredentials("admin@aeroforge.io", "AeroAdmin2026!")}
              className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-left text-xs hover:border-amber-400"
            >
              <span className="block font-bold text-slate-900">Chief Engineer</span>
              <span className="font-mono text-[10px] text-amber-800">ADMIN</span>
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-slate-600">
          Need an account?{" "}
          <Link href="/register" className="font-semibold text-sky-700 hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
