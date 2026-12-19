import Link from "next/link";
import { FALLBACK_NAME } from "@/lib/format";
import type { Product } from "@/lib/products/types";

interface ProductDetailsProps {
  product: Product;
  /** List layout also shows the description. */
  showDescription?: boolean;
}

export function ProductDetails({ product, showDescription }: ProductDetailsProps) {
  const name = product.name?.trim() || FALLBACK_NAME;
  return (
    <div className="min-w-0">
      <h3 title={name} className="line-clamp-2 text-sm leading-snug text-slate-700">
        <Link href={`/products/${product.id}`} className="hover:text-blue-700 hover:underline">
          {name}
        </Link>
      </h3>
      {showDescription && product.description && (
        <p className="mt-1 line-clamp-2 text-sm text-slate-500">{product.description}</p>
      )}
      {product.inStock === false && (
        <p className="mt-1 text-xs font-medium text-red-600">Out of stock</p>
      )}
    </div>
  );
}
