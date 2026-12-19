"use client";

import { useState } from "react";
import { CartIcon, CheckIcon } from "@/components/icons";
import { addToCart } from "@/hooks/use-cart";
import { FALLBACK_NAME } from "@/lib/format";
import type { Product } from "@/lib/products/types";

// Default (product page): solid blue with the banner button's light streak (`shine` keyframes in globals.css).
// `outline` (cards): white with a blue border; the blue slides in from the left on hover.
const SOLID = "relative isolate overflow-hidden bg-blue-600 text-white transition-colors hover:bg-blue-700";
const OUTLINE =
  "border border-blue-600 bg-white bg-[linear-gradient(#2563eb,#2563eb)] bg-[length:0%_100%] bg-no-repeat text-blue-600 transition-[background-size,color] duration-300 ease-out hover:bg-[length:100%_100%] hover:text-white disabled:border-slate-200 disabled:bg-none";

// Ids added since the page was loaded. Lives in memory only, so a refresh clears it.
const addedIds = new Set<string>();

export function AddToCartButton({ product, outline }: { product: Product; outline?: boolean }) {
  const [justAdded, setJustAdded] = useState(() => addedIds.has(product.id));

  const unavailable = product.inStock === false || product.price == null;
  const label = product.inStock === false ? "Out of stock" : product.price == null ? "Unavailable" : "Add To Cart";

  function handleClick() {
    addToCart(product);
    addedIds.add(product.id);
    setJustAdded(true);
  }

  return (
    <button
      type="button"
      disabled={unavailable}
      onClick={handleClick}
      aria-label={unavailable ? undefined : `Add ${product.name ?? FALLBACK_NAME} to cart`}
      className={`group flex h-9 w-full min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 text-sm sm:gap-2 sm:px-3 font-medium disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 ${outline ? OUTLINE : SOLID}`}
    >
      {!outline && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-[45%] animate-[shine_4s_cubic-bezier(0.45,0,0.25,1)_0.3s_infinite] bg-gradient-to-r from-transparent via-white/35 to-transparent group-hover:opacity-0 group-disabled:hidden motion-reduce:hidden"
        />
      )}
      {justAdded ? <CheckIcon className="size-5" /> : <CartIcon className="size-5" />}
      <span className="truncate">{justAdded ? "Added" : label}</span>
      <span className="sr-only" role="status">
        {justAdded ? "Added to cart" : ""}
      </span>
    </button>
  );
}
