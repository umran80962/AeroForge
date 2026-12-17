"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, AlertCircle } from "lucide-react";
import { useCart } from "@/context/CartContext";
import type { ShippingAddress } from "@/types/domain";

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();

  const [address, setAddress] = useState<ShippingAddress>({
    fullName: "",
    street: "",
    city: "",
    state: "",
    postalCode: "",
    country: "United States",
    phone: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("Corporate Card •••• 4242");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    totalAmount: number;
    status: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data: { user?: { name: string; shippingAddress?: ShippingAddress | null } | null }) => {
        if (data.user?.shippingAddress) {
          setAddress(data.user.shippingAddress);
        } else if (data.user?.name) {
          setAddress((prev) => ({ ...prev, fullName: data.user!.name }));
        }
      })
      .catch(() => {});
  }, []);

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;

    setError(null);
    setSubmitting(true);

    try {
      const payloadItems = items.map((it) => {
        if (it.itemType === "DRONE") {
          return {
            itemType: "DRONE" as const,
            droneId: it.droneId,
            quantity: it.quantity,
            assemblyOption: it.assemblyOption,
          };
        }
        if (it.itemType === "COMPONENT") {
          return {
            itemType: "COMPONENT" as const,
            componentId: it.componentId,
            quantity: it.quantity,
            assemblyOption: it.assemblyOption,
          };
        }
        return {
          itemType: "CUSTOM_BUILD" as const,
          customBuildId: it.customBuildId,
          buildName: it.buildName,
          assemblyOption: it.assemblyOption,
          quantity: it.quantity,
          componentIds: it.componentIds,
        };
      });

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: payloadItems,
          shippingAddress: address,
          paymentMethod,
        }),
      });

      const data = (await res.json()) as {
        order?: { orderNumber: string; totalAmount: number; status: string };
        error?: string;
      };

      if (!res.ok || !data.order) {
        setError(data.error || "Order placement failed.");
        return;
      }

      clearCart();
      setConfirmedOrder(data.order);
    } catch {
      setError("Network error while completing checkout.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-lg border border-emerald-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Order {confirmedOrder.orderNumber} Confirmed
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-600">
            Your order has been logged in our assembly queue and inventory has
            been reserved. Use order number{" "}
            <strong className="font-mono text-slate-900">
              {confirmedOrder.orderNumber}
            </strong>{" "}
            anytime on the Support Lookup widget or your Account dashboard.
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-4 rounded border border-slate-200 bg-slate-50 p-4 font-mono text-xs">
            <div>
              <dt className="text-slate-500">STATUS</dt>
              <dd className="mt-1 font-bold text-emerald-700">
                {confirmedOrder.status}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">TOTAL CHARGED</dt>
              <dd className="mt-1 font-bold text-slate-900">
                ${confirmedOrder.totalAmount.toFixed(2)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/account"
              className="rounded bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              View Order Timeline
            </Link>
            <Link
              href="/drones"
              className="rounded border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:border-slate-900"
            >
              Return to Catalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">
        Checkout & Dispatch
      </h1>

      {items.length === 0 ? (
        <div className="mt-6 rounded border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">Your cart is currently empty.</p>
          <Link
            href="/drones"
            className="mt-4 inline-block rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Browse Drones
          </Link>
        </div>
      ) : (
        <form onSubmit={handleCheckout} className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {error && (
              <div className="flex items-start gap-2 rounded border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div className="rounded-md border border-slate-200 bg-white p-5 space-y-4">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-700">
                1. Shipping Destination
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Recipient Full Name
                  </label>
                  <input
                    required
                    value={address.fullName}
                    onChange={(e) =>
                      setAddress({ ...address, fullName: e.target.value })
                    }
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Street Address
                  </label>
                  <input
                    required
                    value={address.street}
                    onChange={(e) =>
                      setAddress({ ...address, street: e.target.value })
                    }
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    City
                  </label>
                  <input
                    required
                    value={address.city}
                    onChange={(e) =>
                      setAddress({ ...address, city: e.target.value })
                    }
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    State / Province
                  </label>
                  <input
                    required
                    value={address.state}
                    onChange={(e) =>
                      setAddress({ ...address, state: e.target.value })
                    }
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Postal Code
                  </label>
                  <input
                    required
                    value={address.postalCode}
                    onChange={(e) =>
                      setAddress({ ...address, postalCode: e.target.value })
                    }
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Phone
                  </label>
                  <input
                    required
                    value={address.phone}
                    onChange={(e) =>
                      setAddress({ ...address, phone: e.target.value })
                    }
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-md border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-700">
                2. Simulated Payment Method
              </h2>
              {[
                "Corporate Card •••• 4242",
                "Hardware Purchase Order (Net-30 Demo)",
                "Instant Wire / ACH Demo",
              ].map((method) => (
                <label
                  key={method}
                  className="flex cursor-pointer items-center gap-3 rounded border border-slate-200 p-3 text-sm hover:border-slate-400"
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === method}
                    onChange={() => setPaymentMethod(method)}
                  />
                  <span className="font-medium text-slate-800">{method}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-md border border-slate-200 bg-white p-5 space-y-4">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-700">
                Line Items ({items.length})
              </h2>
              <ul className="divide-y divide-slate-100 text-xs">
                {items.map((it) => (
                  <li key={it.key} className="flex justify-between gap-3 py-2.5">
                    <div>
                      <p className="font-bold text-slate-900">
                        {it.itemType === "CUSTOM_BUILD" ? it.buildName : it.name}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        Qty {it.quantity} · {it.assemblyOption}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-slate-900">
                      ${(it.unitPrice * it.quantity).toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex items-baseline justify-between border-t border-slate-200 pt-4">
                <span className="font-bold text-slate-900">Order Total</span>
                <span className="font-mono text-2xl font-bold text-slate-900">
                  ${subtotal.toFixed(2)}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                {submitting ? "Allocating SQLite Stock..." : "Place Verified Order"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
