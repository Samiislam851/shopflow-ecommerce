"use client";

import { useRef, type MouseEvent } from "react";
import { CloseIcon } from "@/components/icons";
import type { Product } from "@/lib/products/types";
import { ProductImage } from "./ProductImage";

/**
 * The main product photo with zoom on hover: the photo is magnified around the pointer.
 * On touch screens, which have no hover, a tap opens the photo full screen instead.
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

  const fullScreen = useRef<HTMLDialogElement>(null);
  const openOnTouch = () => {
    if (window.matchMedia("(hover: none)").matches) fullScreen.current?.showModal();
  };

  return (
    <>
      <div
        onMouseMove={follow}
        onClick={openOnTouch}
        className="cursor-zoom-in overflow-hidden rounded-2xl [&_img]:origin-[var(--zoom-x,50%)_var(--zoom-y,50%)] hover:[&_img]:scale-[2]"
      >
        <ProductImage product={product} sizes="(min-width: 768px) 50vw, 100vw" />
      </div>

      {/* A native <dialog> gives Escape to close and focus handling for free. */}
      <dialog
        ref={fullScreen}
        aria-label={`${product.name ?? "Product"} photo`}
        onClick={() => fullScreen.current?.close()}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-black p-0 backdrop:bg-black"
      >
        <button
          type="button"
          aria-label="Close photo"
          className="absolute top-3 right-3 z-10 rounded-full bg-white/20 p-2 text-white"
        >
          <CloseIcon className="size-6" />
        </button>
        <div className="flex h-full items-center">
          <ProductImage product={product} sizes="100vw" className="w-full rounded-none border-0 bg-white" />
        </div>
      </dialog>
    </>
  );
}
