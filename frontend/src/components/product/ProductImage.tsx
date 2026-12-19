"use client";

import { useState } from "react";
import Image from "next/image";
import { CategoryIcon } from "@/components/icons";
import type { Product } from "@/lib/products/types";

interface ProductImageProps {
  product: Product;
  sizes?: string;
  className?: string;
}

/**
 * Shows the product photo, or a tinted placeholder with the category icon when
 * the image is missing or fails to load.
 */
export function ProductImage({
  product,
  sizes = "(min-width: 1280px) 20vw, (min-width: 480px) 45vw, 90vw",
  className = "",
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = product.image && product.image !== failedSrc ? product.image : null;
  const tint = product.tint ?? "#cbd5e1";

  return (
    <div
      className={`relative aspect-square overflow-hidden rounded-2xl border border-slate-200 ${className}`}
      style={src ? undefined : { backgroundColor: `${tint}55` }}
    >
      {src ? (
        <Image
          src={src}
          alt={product.name ?? "Product image"}
          fill
          sizes={sizes}
          className="object-contain p-5 transition-transform duration-300 ease-out group-hover:scale-105"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <div
          role="img"
          aria-label={`${product.name ?? "Product"} (no photo available)`}
          className="absolute inset-0 flex items-center justify-center"
        >
          <span
            className="flex size-3/5 items-center justify-center rounded-[28%] shadow-lg"
            style={{ background: `linear-gradient(145deg, ${tint}, ${tint}99)` }}
          >
            <CategoryIcon category={product.category} className="size-3/5 text-white/90" />
          </span>
        </div>
      )}
    </div>
  );
}
