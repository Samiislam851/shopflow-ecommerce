"use client";

import { createStore } from "@/lib/store/create-store";
import type { Product } from "@/lib/products/types";

// Saved on this device for now. Once accounts exist this becomes a server-side
// list per customer; components only use `useWishlist`, so they won't change.
const wishlistStore = createStore<Product[]>([], "shopflow.wishlist");

export function toggleWishlist(product: Product) {
  wishlistStore.set((items) =>
    items.some((p) => p.id === product.id)
      ? items.filter((p) => p.id !== product.id)
      : [...items, product],
  );
}

export function useWishlist() {
  const items = wishlistStore.useStore();
  return {
    items,
    count: items.length,
    has: (id: string) => items.some((p) => p.id === id),
  };
}
