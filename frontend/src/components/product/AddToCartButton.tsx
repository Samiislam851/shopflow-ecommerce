"use client";

import { useEffect, useRef, useState } from "react";
import { CartIcon, CheckIcon } from "@/components/icons";
import { addToCart } from "@/hooks/use-cart";
import { FALLBACK_NAME } from "@/lib/format";
import type { Product } from "@/lib/products/types";

export function AddToCartButton({ product }: { product: Product }) {
  const [justAdded, setJustAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const unavailable = product.inStock === false || product.price == null;
  const label = product.inStock === false ? "Out of stock" : product.price == null ? "Unavailable" : "Add To Cart";

  function handleClick() {
    addToCart(product);
    setJustAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setJustAdded(false), 1500);
  }

  return (
    <button
      type="button"
      disabled={unavailable}
      onClick={handleClick}
      aria-label={unavailable ? undefined : `Add ${product.name ?? FALLBACK_NAME} to cart`}
      className="flex h-10 w-full min-w-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-2 text-sm sm:gap-2 sm:px-3 font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
    >
      {justAdded ? <CheckIcon className="size-5" /> : <CartIcon className="size-5" />}
      <span className="truncate">{justAdded ? "Added" : label}</span>
      <span className="sr-only" role="status">
        {justAdded ? "Added to cart" : ""}
      </span>
    </button>
  );
}
