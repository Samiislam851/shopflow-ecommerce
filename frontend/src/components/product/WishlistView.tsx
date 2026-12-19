"use client";

import Link from "next/link";
import { useEffect } from "react";
import { primaryButton, secondaryButton, StateMessage } from "@/components/common/StateMessage";
import { loadWishlist, useWishlist } from "@/hooks/use-wishlist";
import { WishlistRow } from "./WishlistRow";

export function WishlistView() {
  const { items, loaded, failed } = useWishlist();

  // The page is where the full list (saved dates, how many users want each product) is fetched.
  useEffect(() => {
    void loadWishlist();
  }, []);

  if (failed) {
    return (
      <StateMessage variant="error" title="Couldn't load your wishlist" description="Check your connection and try again.">
        <button type="button" onClick={() => void loadWishlist()} className={secondaryButton}>
          Try again
        </button>
      </StateMessage>
    );
  }
  if (!loaded) return <p role="status" className="text-sm text-slate-500">Loading your wishlist…</p>;

  if (items.length === 0) {
    return (
      <StateMessage
        variant="empty"
        title="Nothing saved yet"
        description="Tap the heart on any product to keep it here for later."
      >
        <Link href="/products" className={primaryButton}>
          Browse products
        </Link>
      </StateMessage>
    );
  }

  return (
    <>
      <p className="mb-6 text-sm text-slate-500">
        {items.length} saved item{items.length === 1 ? "" : "s"}.
      </p>
      <ul className="divide-y divide-slate-200 border-y border-slate-200">
        {items.map((product) => (
          <li key={product.id}>
            <WishlistRow product={product} />
          </li>
        ))}
      </ul>
    </>
  );
}
