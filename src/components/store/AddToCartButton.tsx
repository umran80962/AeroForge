"use client";

import React, { useState } from "react";
import { ShoppingBag, Check } from "lucide-react";
import { useCart, type CartItem } from "@/context/CartContext";

interface AddToCartButtonProps {
  item: CartItem;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export function AddToCartButton({
  item,
  disabled = false,
  label = "Add to Cart",
  className = "",
}: AddToCartButtonProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  function handleClick() {
    addItem(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleClick}
      className={`inline-flex items-center justify-center gap-2 rounded bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {added ? (
        <>
          <Check className="h-4 w-4 text-emerald-400" />
          <span>Added to Cart</span>
        </>
      ) : (
        <>
          <ShoppingBag className="h-4 w-4 text-amber-400" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
