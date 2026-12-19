"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toggleWishlist, useWishlist } from "@/hooks/use-wishlist";
import { FALLBACK_NAME, formatPrice } from "@/lib/format";
import type { Product, ProductDetail } from "@/lib/products/types";
import { AddToCartButton } from "./AddToCartButton";
import { ProductImage } from "./ProductImage";
import { ProductZoomImage } from "./ProductZoomImage";
import { ProductPrice } from "./ProductPrice";
import { Stars } from "./Stars";
import { WishlistCount } from "./WishlistCount";

/** Gallery, variant choice, price, stock and the cart / wishlist buttons. */
export function ProductOverview({ product }: { product: ProductDetail }) {
  const { variants, images, wishlistCount = 0 } = product;
  const [variantId, setVariantId] = useState(() => (variants.find((v) => v.stock > 0) ?? variants[0])?.id);
  const [imageIndex, setImageIndex] = useState(0);
  const { has, ready } = useWishlist();
  const router = useRouter();

  const variant = variants.find((v) => v.id === variantId);
  const name = product.name?.trim() || FALLBACK_NAME;
  const saved = has(product.id);

  // Photos shared by every variant, plus the chosen variant's own.
  const gallery = images.filter((i) => i.variantId === null || i.variantId === variant?.id);
  const shownImage = gallery[imageIndex]?.url ?? product.image;

  // What goes in the cart: the chosen variant, with its own name and price.
  const cartItem: Product = variant
    ? {
        ...product,
        id: `${product.id}-${variant.id}`,
        name: `${name} (${[variant.name, variant.color].filter(Boolean).join(", ")})`,
        price: variant.price,
        inStock: variant.stock > 0,
      }
    : product;

  return (
    <div className="mt-6 grid gap-8 md:grid-cols-2 lg:gap-14">
      <div className="md:mx-auto md:w-[70%]">
        <ProductZoomImage product={{ ...product, image: shownImage }} />
        {gallery.length > 1 && (
          <div className="mt-3 flex gap-2">
            {gallery.map((image, index) => (
              <button
                key={image.url}
                type="button"
                aria-label={`Show photo ${index + 1}`}
                aria-pressed={index === imageIndex}
                onClick={() => setImageIndex(index)}
                className={`w-16 overflow-hidden rounded-lg border-2 ${index === imageIndex ? "border-blue-600" : "border-transparent"}`}
              >
                <ProductImage product={{ ...product, image: image.url }} sizes="64px" className="rounded-none border-0" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{name}</h1>
        {product.brand && <p className="text-sm text-slate-600">Brand: <span className="font-medium text-slate-900">{product.brand}</span></p>}
        {product.averageRating !== null && (
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <Stars rating={product.averageRating} /> {product.averageRating} ({product.reviewCount} reviews)
          </p>
        )}

        <ProductPrice price={variant?.price ?? product.price} className="sm:text-3xl" />
        <p className={`text-sm font-medium ${cartItem.inStock === false ? "text-red-600" : "text-green-700"}`}>
          {cartItem.inStock === false ? "Out of stock" : "In stock"}
        </p>

        {variants.length > 0 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Choose an option">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                disabled={v.stock === 0}
                aria-pressed={v.id === variantId}
                onClick={() => {
                  setVariantId(v.id);
                  setImageIndex(0);
                }}
                className={`rounded-lg border px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:text-slate-400 disabled:line-through ${
                  v.id === variantId ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-300 text-slate-700"
                }`}
              >
                {[v.name, v.color].filter(Boolean).join(" · ")}
                <span className="block text-xs">{formatPrice(v.price)}</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex max-w-md gap-3">
          <AddToCartButton key={cartItem.id} product={cartItem} />
          <button
            type="button"
            aria-pressed={saved}
            disabled={!ready}
            onClick={async () => {
              await toggleWishlist(product);
              router.refresh(); // the "users want it" count comes from the server
            }}
            className="h-9 w-full min-w-0 rounded-lg border border-blue-600 px-2 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 disabled:cursor-wait disabled:border-slate-200 disabled:text-slate-400 disabled:hover:bg-transparent sm:px-3"
          >
            {saved ? "Remove from wishlist" : "Add to wishlist"}
          </button>
        </div>
        <WishlistCount count={wishlistCount} />

        {product.description && <p className="whitespace-pre-line text-slate-600">{product.description}</p>}
      </div>
    </div>
  );
}
