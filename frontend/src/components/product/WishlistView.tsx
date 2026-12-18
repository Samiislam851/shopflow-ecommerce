"use client";

import Link from "next/link";
import { primaryButton, StateMessage } from "@/components/common/StateMessage";
import { useWishlist } from "@/hooks/use-wishlist";
import { ProductGrid } from "./ProductGrid";

export function WishlistView() {
  const { items } = useWishlist();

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
        {items.length} saved item{items.length === 1 ? "" : "s"}. Saved on this device until accounts are available.
      </p>
      <ProductGrid products={items} />
    </>
  );
}
