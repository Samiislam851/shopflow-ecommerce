"use client";

import { HeartIcon } from "@/components/icons";
import { toggleWishlist, useWishlist } from "@/hooks/use-wishlist";
import { FALLBACK_NAME } from "@/lib/format";
import type { Product } from "@/lib/products/types";

export function WishlistButton({ product, className = "" }: { product: Product; className?: string }) {
  const { has } = useWishlist();
  const saved = has(product.id);
  const name = product.name ?? FALLBACK_NAME;

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      onClick={() => toggleWishlist(product)}
      className={`rounded-full p-1.5 transition-colors ${
        saved ? "text-blue-600" : "text-slate-400 hover:text-blue-600"
      } ${className}`}
    >
      <HeartIcon filled={saved} className="size-5" />
    </button>
  );
}
