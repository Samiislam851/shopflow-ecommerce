"use client";

import { dismissWishlistNotice, useWishlistNotice } from "@/hooks/use-wishlist";

/** Tells the shopper when a wishlist save or remove failed. Disappears after a few seconds. */
export function WishlistNotice() {
  const message = useWishlistNotice();
  if (!message) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-4 bottom-6 z-50 mx-auto flex max-w-md items-start gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg"
    >
      <p className="flex-1">{message}</p>
      <button type="button" onClick={dismissWishlistNotice} className="font-medium text-blue-300 hover:text-white">
        Dismiss
      </button>
    </div>
  );
}
