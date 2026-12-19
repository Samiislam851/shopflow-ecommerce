import Link from "next/link";
import { FALLBACK_NAME } from "@/lib/format";
import type { Product } from "@/lib/products/types";

export function ProductDetails({ product }: { product: Product }) {
  const name = product.name?.trim() || FALLBACK_NAME;
  return (
    <div className="min-w-0">
      <h3 title={name} className="line-clamp-2 text-base leading-snug font-bold text-slate-800">
        <Link href={`/products/${product.id}`} className="after:absolute after:inset-0">
          {name}
        </Link>
      </h3>
      {product.description && (
        <p className="mt-1 line-clamp-2 text-sm text-slate-500">{product.description}</p>
      )}
      {product.inStock === false && (
        <p className="mt-1 text-xs font-medium text-red-600">Out of stock</p>
      )}
    </div>
  );
}
