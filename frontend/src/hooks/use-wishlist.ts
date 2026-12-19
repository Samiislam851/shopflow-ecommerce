"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import { api, readToken } from "@/lib/auth/session";
import { toProduct } from "@/lib/products/service";
import type { Product, SavedProduct } from "@/lib/products/types";
import { createStore } from "@/lib/store/create-store";

// The server is the source of truth: the list is loaded after sign-in and kept only in memory.
// `null` = not loaded yet, "error" = the load failed. Components only use `useWishlist`.
const wishlistStore = createStore<SavedProduct[] | "error" | null>(null);

// The message for the last failed save or remove. It clears itself after a few seconds.
const noticeStore = createStore<string | null>(null);
let noticeTimer: ReturnType<typeof setTimeout> | undefined;

export const useWishlistNotice = noticeStore.useStore;

export function dismissWishlistNotice() {
  clearTimeout(noticeTimer);
  noticeStore.set(() => null);
}

function showNotice(message: string) {
  dismissWishlistNotice();
  noticeStore.set(() => message);
  noticeTimer = setTimeout(dismissWishlistNotice, 6000);
}

/** Says what went wrong in words a shopper can act on. */
function failureMessage(error: unknown, action: "add" | "remove", name: string): string {
  const response = (error as { response?: { status?: number } }).response;
  const what = action === "add" ? `save "${name}" to your wishlist` : `remove "${name}" from your wishlist`;
  if (!response) return `Couldn't ${what}. Check your connection and try again.`;
  if (response.status === 404) return `Couldn't ${what}: this product is no longer available.`;
  if (response.status === 403) return "Only customer accounts have a wishlist. Sign in with a customer account to save products.";
  return `Couldn't ${what}. Please try again.`;
}

interface ApiWishlistItem {
  product: Parameters<typeof toProduct>[0];
  added_at: string;
  wishlist_count: number;
}

/** Fetches the signed-in customer's list. Admins get 403 from the API: for them it is empty. */
export async function loadWishlist() {
  try {
    const { data } = await api.get<ApiWishlistItem[]>("/wishlist");
    wishlistStore.set(() =>
      data.map((item) => ({ ...toProduct(item.product), addedAt: item.added_at, wishlistCount: item.wishlist_count })),
    );
  } catch (error) {
    wishlistStore.set(() => ((error as { response?: { status?: number } }).response?.status === 403 ? [] : "error"));
  }
}

/** Forget the list (on sign-out), so the next account never sees it. */
export const clearWishlist = () => wishlistStore.set(() => null);

/** Saves or removes a product. Updates the screen at once and puts it back, with a message, if the server says no. */
export async function toggleWishlist(product: Product) {
  // Only signed-in customers have a wishlist: others sign in first, then come back to this page.
  if (!readToken()) {
    // A plain navigation: this function lives outside React, so it has no router.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    location.href = `/login?redirect=${encodeURIComponent(location.pathname + location.search)}`;
    return;
  }
  let before: SavedProduct[] = [];
  wishlistStore.set((current) => {
    before = Array.isArray(current) ? current : [];
    return before.some((p) => p.id === product.id)
      ? before.filter((p) => p.id !== product.id)
      : [{ ...product, addedAt: new Date().toISOString() }, ...before];
  });
  const wasSaved = before.some((p) => p.id === product.id);
  try {
    await (wasSaved ? api.delete(`/wishlist/${product.id}`) : api.put(`/wishlist/${product.id}`));
    if (!wasSaved) await loadWishlist(); // brings in the saved date and how many users want it
  } catch (error) {
    wishlistStore.set(() => before);
    showNotice(failureMessage(error, wasSaved ? "remove" : "add", product.name?.trim() || "this product"));
  }
}

export function useWishlist() {
  const stored = wishlistStore.useStore();
  const { status } = useAuth();
  const items = Array.isArray(stored) ? stored : [];
  return {
    items,
    count: items.length,
    loaded: Array.isArray(stored),
    failed: stored === "error",
    /** False while we still don't know what is saved, so buttons wait instead of showing a wrong state. */
    ready: status === "unauthenticated" || stored !== null,
    has: (id: string) => items.some((p) => p.id === id),
  };
}
