"use client";

import { useMemo } from "react";
import { createStore } from "@/lib/store/create-store";
import type { Product } from "@/lib/products/types";

export interface CartLine {
  product: Product;
  quantity: number;
}

const MAX_QUANTITY = 99;

const cartStore = createStore<CartLine[]>([], "shopflow.cart");

export function addToCart(product: Product) {
  if (product.price == null) return; // can't buy something without a price
  cartStore.set((lines) => {
    const existing = lines.find((l) => l.product.id === product.id);
    if (!existing) return [...lines, { product, quantity: 1 }];
    return lines.map((l) =>
      l.product.id === product.id
        ? { ...l, quantity: Math.min(l.quantity + 1, MAX_QUANTITY) }
        : l,
    );
  });
}

export function setCartQuantity(productId: string, quantity: number) {
  cartStore.set((lines) =>
    quantity <= 0
      ? lines.filter((l) => l.product.id !== productId)
      : lines.map((l) =>
          l.product.id === productId
            ? { ...l, quantity: Math.min(quantity, MAX_QUANTITY) }
            : l,
        ),
  );
}

export function removeFromCart(productId: string) {
  cartStore.set((lines) => lines.filter((l) => l.product.id !== productId));
}

export function clearCart() {
  cartStore.set(() => []);
}

export function useCart() {
  const lines = cartStore.useStore();
  return useMemo(
    () => ({
      lines,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      subtotal: lines.reduce((sum, l) => sum + (l.product.price ?? 0) * l.quantity, 0),
    }),
    [lines],
  );
}
