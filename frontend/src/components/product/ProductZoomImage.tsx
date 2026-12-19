"use client";

import type { MouseEvent } from "react";
import type { Product } from "@/lib/products/types";
import { ProductImage } from "./ProductImage";

/**
 * The main product photo with zoom on hover: the photo is magnified around the pointer.
 * It is plain CSS (a scale on the image, with its origin set to the pointer), so there is no
 * library to load. Replace this file's body to change how zoom works.
 */
export function ProductZoomImage({ product }: { product: Product }) {
  // Only the pointer position is written, straight to the element: no re-render per mouse move.
  const follow = (event: MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--zoom-x", `${((event.clientX - box.left) / box.width) * 100}%`);
    event.currentTarget.style.setProperty("--zoom-y", `${((event.clientY - box.top) / box.height) * 100}%`);
  };

  return (
    <div
      onMouseMove={follow}
      className="cursor-zoom-in overflow-hidden rounded-2xl [&_img]:origin-[var(--zoom-x,50%)_var(--zoom-y,50%)] hover:[&_img]:scale-[2]"
    >
      <ProductImage product={product} sizes="(min-width: 768px) 50vw, 100vw" />
    </div>
  );
}
