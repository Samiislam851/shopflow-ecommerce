import Link from "next/link";
import { toggleWishlist } from "@/hooks/use-wishlist";
import { FALLBACK_NAME } from "@/lib/format";
import type { SavedProduct } from "@/lib/products/types";
import { AddToCartButton } from "./AddToCartButton";
import { ProductDetails } from "./ProductDetails";
import { ProductImage } from "./ProductImage";
import { ProductPrice } from "./ProductPrice";
import { WishlistCount } from "./WishlistCount";

/** A saved product as one row of the wishlist: its details, when it was saved, and the cart / remove buttons. */
export function WishlistRow({ product }: { product: SavedProduct }) {
  return (
    <article className="group relative flex gap-4 py-5 sm:gap-6">
      <Link href={`/products/${product.id}`} tabIndex={-1} aria-hidden className="w-28 shrink-0 sm:w-40">
        <ProductImage product={product} />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center sm:gap-6">
        <div className="min-w-0 space-y-1">
          <ProductDetails product={product} />
          <ProductPrice price={product.price} />
          {product.addedAt && (
            <p className="text-sm text-slate-500">
              Saved on {new Date(product.addedAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}
            </p>
          )}
          <WishlistCount count={product.wishlistCount} />
        </div>

        <div className="relative z-10 flex w-36 shrink-0 flex-col gap-2">
          <AddToCartButton product={product} outline />
          <button
            type="button"
            aria-label={`Remove from wishlist: ${product.name ?? FALLBACK_NAME}`}
            onClick={() => toggleWishlist(product)}
            className="h-9 w-full rounded-lg border border-red-600 px-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-600 hover:text-white"
          >
            Remove
          </button>
        </div>
      </div>
    </article>
  );
}
