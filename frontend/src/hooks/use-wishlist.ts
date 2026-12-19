"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import { api, readToken } from "@/lib/auth/session";
import { toProduct } from "@/lib/products/service";
import type { Product, SavedProduct } from "@/lib/products/types";
import { createStore } from "@/lib/store/create-store";

// The server is the source of truth and nothing is kept in localStorage. Two stores, two API calls:
//  - idsStore: which products are saved (and so the count). Loaded once after sign-in, from the small
//    GET /wishlist/summary. It is all the heart icons and the header badge need.
//  - listStore: the full list with details. Loaded only when the wishlist page opens, from GET /wishlist.
// `null` = not loaded yet, "error" = the load failed. Components only use `useWishlist`.
const idsStore = createStore<string[] | null>(null);
const listStore = createStore<SavedProduct[] | "error" | null>(null);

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

const statusOf = (error: unknown) => (error as { response?: { status?: number } }).response?.status;

// A visitor who clicks a heart is sent to sign in. The product waits here (this tab only) and is saved after sign-in.
const PENDING_KEY = "shopflow.wishlist-pending";

/** After sign-in: fetches only the saved ids. Admins get 403 from the API: for them it is empty. */
export async function loadWishlistSummary() {
  try {
    const { data } = await api.get<{ product_ids: number[] }>("/wishlist/summary");
    const ids = data.product_ids.map(String);
    idsStore.set(() => ids);
    const pending = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    if (pending) {
      const product: Product = JSON.parse(pending);
      if (!ids.includes(product.id)) void toggleWishlist(product);
    }
  } catch (error) {
    idsStore.set(() => (statusOf(error) === 403 ? [] : null));
  }
}

/** On the wishlist page: fetches the full list, and refreshes the saved ids from it. */
export async function loadWishlist() {
  try {
    const { data } = await api.get<ApiWishlistItem[]>("/wishlist");
    const items = data.map((item) => ({ ...toProduct(item.product), addedAt: item.added_at, wishlistCount: item.wishlist_count }));
    listStore.set(() => items);
    idsStore.set(() => items.map((p) => p.id));
  } catch (error) {
    listStore.set(() => (statusOf(error) === 403 ? [] : "error"));
  }
}

/** Forget everything (on sign-out), so the next account never sees it. */
export function clearWishlist() {
  idsStore.set(() => null);
  listStore.set(() => null);
}

/** Saves or removes a product. Updates the screen at once and puts it back, with a message, if the server says no. */
export async function toggleWishlist(product: Product) {
  // Only signed-in customers have a wishlist: others sign in first, then come back to this page.
  if (!readToken()) {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(product));
    // A plain navigation: this function lives outside React, so it has no router.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    location.href = `/login?redirect=${encodeURIComponent(location.pathname + location.search)}`;
    return;
  }
  let idsBefore: string[] = [];
  let listBefore: SavedProduct[] | "error" | null = null;
  idsStore.set((current) => {
    idsBefore = current ?? [];
    return idsBefore.includes(product.id) ? idsBefore.filter((id) => id !== product.id) : [product.id, ...idsBefore];
  });
  const wasSaved = idsBefore.includes(product.id);
  // The full list is only kept in step if the page has loaded it; otherwise the page fetches it later.
  listStore.set((current) => {
    listBefore = current;
    if (!Array.isArray(current)) return current;
    return wasSaved
      ? current.filter((p) => p.id !== product.id)
      : [{ ...product, addedAt: new Date().toISOString() }, ...current];
  });
  try {
    await (wasSaved ? api.delete(`/wishlist/${product.id}`) : api.put(`/wishlist/${product.id}`));
  } catch (error) {
    idsStore.set(() => idsBefore);
    listStore.set(() => listBefore);
    showNotice(failureMessage(error, wasSaved ? "remove" : "add", product.name?.trim() || "this product"));
  }
}

export function useWishlist() {
  const ids = idsStore.useStore();
  const list = listStore.useStore();
  const { status } = useAuth();
  const items = Array.isArray(list) ? list : [];
  return {
    items,
    count: ids?.length ?? 0,
    loaded: Array.isArray(list),
    failed: list === "error",
    /** False while we still don't know what is saved, so buttons wait instead of showing a wrong state. */
    ready: status === "unauthenticated" || ids !== null,
    has: (id: string) => ids?.includes(id) ?? false,
  };
}
