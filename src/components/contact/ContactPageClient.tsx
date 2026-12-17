"use client";

import React, { useState } from "react";
import { Send, Search, ChevronDown, CheckCircle2 } from "lucide-react";

const FAQS = [
  {
    q: "How long does Pre-Assembled & Bench-Tested custom build fulfillment take?",
    a: "Every pre-assembled custom build undergoes soldering QC, Betaflight PID & RPM filter tuning, and a 5-minute hover stress test in our Seattle flight cage. Dispatch typically occurs within 3 business days.",
  },
  {
    q: "What happens if my custom parts have a voltage or prop clearance conflict?",
    a: "Our 3D Configurator runs deterministic checks against frame prop-max clearance, motor bolt spacing, stack mounting dimensions, and ESC/motor LiPo cell ratings before checkout.",
  },
  {
    q: "Do you support fleet/industrial purchase orders for AgriSurvey M600 units?",
    a: "Yes. Select 'Bulk / Industrial Order' in the inquiry form below and include your desired payload (multispectral, thermal, or LiDAR) and fleet count.",
  },
  {
    q: "What is covered by the 1-year carbon airframe crash replacement credit?",
    a: "If you fracture a Toray T700 carbon arm or plate within 12 months, submit a photo via this support form to receive a 50% replacement credit toward spare plates.",
  },
];

export function ContactPageClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("General Support");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [lookupNumber, setLookupNumber] = useState("AF-2026-1042");
  const [lookupResult, setLookupResult] = useState<{
    orderNumber: string;
    status: string;
    totalAmount: number;
    createdAt: string;
    items: Array<{ nameSnapshot: string; quantity: number }>;
  } | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const fullSubject = `[${category}] ${subject}`.trim();
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, subject: fullSubject, message }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || "Unable to submit inquiry.");
      return;
    }
    setSubmitted(true);
    setSubject("");
    setMessage("");
  }

  async function handleOrderLookup(e: React.FormEvent) {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);
    const res = await fetch(
      `/api/orders/lookup?orderNumber=${encodeURIComponent(lookupNumber)}`
    );
    const data = (await res.json()) as {
      order?: typeof lookupResult;
      error?: string;
    };
    if (!res.ok || !data.order) {
      setLookupError(data.error || "Order not found.");
      return;
    }
    setLookupResult(data.order);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Technical Support & Enterprise Dispatch
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Submit a custom build consultation, warranty request, or track an
          active build in real time.
        </p>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Support Form */}
        <div className="lg:col-span-7">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">
              Send Engineering Inquiry
            </h2>

            {submitted && (
              <div className="mt-4 flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Inquiry logged to support queue. An engineer will reply shortly.
              </div>
            )}

            {error && (
              <div className="mt-4 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {error}
              </div>
            )}

            <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Your Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Inquiry Department
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option>General Support</option>
                    <option>Custom Build Consultation</option>
                    <option>Bulk / Industrial Order</option>
                    <option>Warranty / Repair</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Subject
                  </label>
                  <input
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. LiDAR payload voltage rail"
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Technical Details
                </label>
                <textarea
                  required
                  rows={4}
                  minLength={10}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Include frame size, target payload, or order number..."
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <Send className="h-4 w-4 text-amber-400" />
                Submit Inquiry
              </button>
            </form>
          </div>
        </div>

        {/* Live Order Lookup + FAQ */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-6 text-white">
            <h2 className="text-base font-bold text-white">
              Order Status Lookup
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Check assembly bench progress using your order ID (try{" "}
              <code className="text-sky-300">AF-2026-1042</code>).
            </p>
            <form onSubmit={handleOrderLookup} className="mt-4 flex gap-2">
              <input
                type="text"
                value={lookupNumber}
                onChange={(e) => setLookupNumber(e.target.value)}
                placeholder="AF-2026-1042"
                aria-label="Order Number"
                className="flex-1 rounded border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white focus:border-sky-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
              >
                <Search className="h-3.5 w-3.5" />
                Lookup
              </button>
            </form>

            {lookupError && (
              <p className="mt-3 font-mono text-xs text-rose-400">
                {lookupError}
              </p>
            )}

            {lookupResult && (
              <div className="mt-4 rounded border border-slate-800 bg-slate-900 p-3.5 font-mono text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">ORDER</span>
                  <span className="font-bold text-white">
                    {lookupResult.orderNumber}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">STATUS</span>
                  <span className="font-bold text-amber-400">
                    {lookupResult.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">TOTAL</span>
                  <span>${lookupResult.totalAmount.toFixed(2)}</span>
                </div>
                <div className="border-t border-slate-800 pt-2 text-[11px] text-slate-300">
                  {lookupResult.items.map((it, i) => (
                    <div key={i}>
                      {it.quantity}x {it.nameSnapshot}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-slate-900">
              Engineering & Dispatch FAQ
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {FAQS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q} className="py-3">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-2 text-left text-xs font-bold text-slate-900"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {open && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
