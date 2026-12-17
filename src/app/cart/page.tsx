"use client";

import React from "react";
import Link from "next/link";
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Flight Dispatch Cart
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ready-to-Fly airframes, spare components, and custom 3D builds.
          </p>
        </div>
        <Link
          href="/drones"
          className="text-sm font-semibold text-sky-700 hover:text-sky-800"
        >
          Continue browsing
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="mt-10 rounded-lg border border-slate-200 bg-white p-12 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            Your cart is empty
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Explore our RTF catalog or build a custom multirotor in the 3D
            Configurator.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/drones"
              className="rounded bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Shop RTF Drones
            </Link>
            <Link
              href="/builder"
              className="rounded border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:border-slate-900"
            >
              Open 3D Builder
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => (
              <div
                key={item.key}
                className="flex flex-col justify-between gap-4 rounded-md border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                      {item.itemType.replace("_", " ")}
                    </span>
                    <span>{item.assemblyOption}</span>
                  </div>
                  <h2 className="mt-1.5 text-base font-bold text-slate-900">
                    {item.itemType === "CUSTOM_BUILD" ? item.buildName : item.name}
                  </h2>
                  {item.itemType === "CUSTOM_BUILD" && (
                    <p className="mt-0.5 font-mono text-xs text-slate-500">
                      {item.summaryText}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center rounded border border-slate-200">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => updateQuantity(item.key, item.quantity - 1)}
                      className="p-1.5 text-slate-600 hover:bg-slate-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono text-xs font-bold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => updateQuantity(item.key, item.quantity + 1)}
                      className="p-1.5 text-slate-600 hover:bg-slate-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <span className="w-24 text-right font-mono text-sm font-bold text-slate-900">
                    ${(item.unitPrice * item.quantity).toFixed(2)}
                  </span>

                  <button
                    type="button"
                    aria-label="Remove item"
                    onClick={() => removeItem(item.key)}
                    className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-md border border-slate-200 bg-white p-5 space-y-4">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-700">
                Order Summary
              </h2>
              <div className="space-y-2 border-b border-slate-100 pb-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Hardware Subtotal</span>
                  <span className="font-mono font-semibold text-slate-900">
                    ${subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Insured Ground Shipping</span>
                  <span className="font-mono text-emerald-700 font-semibold">
                    FREE
                  </span>
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="font-bold text-slate-900">Total</span>
                <span className="font-mono text-2xl font-bold text-slate-900">
                  ${subtotal.toFixed(2)}
                </span>
              </div>

              <Link
                href="/checkout"
                className="flex w-full items-center justify-center gap-2 rounded bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
