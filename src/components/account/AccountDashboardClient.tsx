"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  Package,
  Wrench,
  RotateCcw,
  Trash2,
  MapPin,
  Check,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import type { OrderStatus, ShippingAddress } from "@/types/domain";

interface AccountOrderItem {
  id: number;
  droneId: number | null;
  componentId: number | null;
  customBuildId: number | null;
  itemType: "DRONE" | "COMPONENT" | "CUSTOM_BUILD";
  nameSnapshot: string;
  assemblyOption: string | null;
  unitPrice: number;
  quantity: number;
}

interface AccountOrder {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  paymentMethod: string;
  createdAt: string;
  items: AccountOrderItem[];
}

interface SavedBuild {
  id: number;
  name: string;
  frameId: number;
  motorId: number;
  propellerId: number;
  stackId: number;
  cameraId: number;
  vtxId: number;
  batteryId: number;
  totalWeightGrams: number;
  estimatedThrustGrams: number;
  thrustToWeightRatio: number;
  estimatedFlightMins: number;
  totalPrice: number;
  createdAt: string;
}

const TIMELINE_STEPS: OrderStatus[] = [
  "PAID",
  "ASSEMBLING",
  "SHIPPED",
  "DELIVERED",
];

export function AccountDashboardClient({
  user,
  initialOrders,
  initialBuilds,
}: {
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    shippingAddress: ShippingAddress | null;
  };
  initialOrders: AccountOrder[];
  initialBuilds: SavedBuild[];
}) {
  const router = useRouter();
  const { addItem } = useCart();

  const [builds, setBuilds] = useState(initialBuilds);
  const [name, setName] = useState(user.name);
  const [address, setAddress] = useState<ShippingAddress>(
    user.shippingAddress ?? {
      fullName: user.name,
      street: "",
      city: "",
      state: "",
      postalCode: "",
      country: "United States",
      phone: "",
    }
  );
  const [savedNotice, setSavedNotice] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function handleDeleteBuild(id: number) {
    const res = await fetch(`/api/builds/${id}`, { method: "DELETE" });
    if (res.ok) {
      setBuilds((prev) => prev.filter((b) => b.id !== id));
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, shippingAddress: address }),
    });
    if (res.ok) {
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
      router.refresh();
    }
  }

  function handleReorder(order: AccountOrder) {
    for (const item of order.items) {
      if (item.itemType === "DRONE" && item.droneId) {
        addItem({
          key: `drone-${item.droneId}`,
          itemType: "DRONE",
          droneId: item.droneId,
          slug: "",
          name: item.nameSnapshot,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          posterUrl: "/posters/apex-x5-pro.png",
          assemblyOption: item.assemblyOption || "RTF Bench-Tested",
        });
      } else if (item.itemType === "COMPONENT" && item.componentId) {
        addItem({
          key: `comp-${item.componentId}`,
          itemType: "COMPONENT",
          componentId: item.componentId,
          slug: "",
          name: item.nameSnapshot,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          posterUrl: "/posters/frame-5inch.png",
          assemblyOption: item.assemblyOption || "Spare Part",
        });
      }
    }
    router.push("/cart");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {user.name}
          </h1>
          <p className="font-mono text-xs text-slate-500">{user.email}</p>
        </div>

        <div className="flex items-center gap-2">
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="rounded border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
            >
              Open Admin Control Panel
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Order History & Live Status Timeline */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-slate-700" />
          <h2 className="text-xl font-bold text-slate-900">
            Order History & Dispatch Timelines
          </h2>
        </div>

        {initialOrders.length === 0 ? (
          <div className="rounded-md border border-slate-200 bg-white p-6 text-sm text-slate-600">
            No orders placed yet.{" "}
            <Link href="/drones" className="font-semibold text-sky-700 underline">
              Explore RTF drones
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {initialOrders.map((ord) => {
              const activeIdx = TIMELINE_STEPS.indexOf(ord.status);
              return (
                <div
                  key={ord.id}
                  className="rounded-md border border-slate-200 bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {ord.orderNumber}
                      </span>
                      <span className="ml-3 font-mono text-xs text-slate-500">
                        {ord.createdAt}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        ${ord.totalAmount.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleReorder(ord)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-slate-900"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Re-Order
                      </button>
                    </div>
                  </div>

                  {/* Status Timeline */}
                  {ord.status === "CANCELLED" ? (
                    <div className="rounded bg-rose-50 px-3 py-1.5 font-mono text-xs font-bold text-rose-700">
                      STATUS: CANCELLED
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {TIMELINE_STEPS.map((step, idx) => {
                        const completed = activeIdx >= idx;
                        return (
                          <div
                            key={step}
                            className={`rounded border px-2.5 py-1.5 font-mono text-[11px] ${
                              completed
                                ? "border-emerald-300 bg-emerald-50 font-bold text-emerald-900"
                                : "border-slate-200 bg-slate-50 text-slate-400"
                            }`}
                          >
                            {step}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <ul className="space-y-1 text-xs text-slate-700">
                    {ord.items.map((it) => (
                      <li key={it.id} className="flex justify-between font-mono">
                        <span>
                          {it.quantity}x {it.nameSnapshot}
                        </span>
                        <span>${(it.unitPrice * it.quantity).toFixed(2)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved Custom Drone Builds + Shipping Profile */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-slate-700" />
              <h2 className="text-xl font-bold text-slate-900">
                Saved Custom 3D Builds
              </h2>
            </div>
            <Link
              href="/builder"
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              + New Configuration
            </Link>
          </div>

          {builds.length === 0 ? (
            <div className="rounded-md border border-slate-200 bg-white p-6 text-sm text-slate-600">
              No saved custom builds yet. Open the 3D Configurator to save a
              configuration.
            </div>
          ) : (
            <div className="space-y-3">
              {builds.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-white p-4"
                >
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {b.name}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-slate-500">
                      {b.totalWeightGrams}g AUW · {b.thrustToWeightRatio}:1 TWR ·{" "}
                      {b.estimatedFlightMins}m flight · ${b.totalPrice.toFixed(2)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/builder?buildId=${b.id}`}
                      className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Load in 3D Builder
                    </Link>
                    <button
                      type="button"
                      aria-label="Delete saved build"
                      onClick={() => handleDeleteBuild(b.id)}
                      className="rounded border border-slate-200 p-1.5 text-slate-400 hover:border-rose-300 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-slate-700" />
            <h2 className="text-xl font-bold text-slate-900">
              Saved Shipping Profile
            </h2>
          </div>

          <form
            onSubmit={handleSaveProfile}
            className="rounded-md border border-slate-200 bg-white p-5 space-y-3"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Account Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Recipient Full Name
              </label>
              <input
                required
                value={address.fullName}
                onChange={(e) =>
                  setAddress({ ...address, fullName: e.target.value })
                }
                className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Street
              </label>
              <input
                required
                value={address.street}
                onChange={(e) =>
                  setAddress({ ...address, street: e.target.value })
                }
                className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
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
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  State
                </label>
                <input
                  required
                  value={address.state}
                  onChange={(e) =>
                    setAddress({ ...address, state: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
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
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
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
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {savedNotice ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  Profile Saved
                </>
              ) : (
                "Save Shipping Profile"
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
