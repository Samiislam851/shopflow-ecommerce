import Link from "next/link";
import type { Product, ViewMode } from "@/lib/products/types";
import { AddToCartButton } from "./AddToCartButton";
import { ProductDetails } from "./ProductDetails";
import { ProductImage } from "./ProductImage";
import { ProductPrice } from "./ProductPrice";
import { Stars } from "./Stars";
import { WishlistButton } from "./WishlistButton";

interface ProductCardProps {
  product: Product;
  layout?: ViewMode;
}

export function ProductCard({ product, layout = "grid" }: ProductCardProps) {
  const isList = layout === "list";

  return (
    <article className={isList ? "group relative flex gap-4 sm:gap-6" : "group relative flex h-full flex-col"}>
      <div className={`relative ${isList ? "w-32 shrink-0 sm:w-48" : ""}`}>
        <Link href={`/products/${product.id}`} tabIndex={-1} aria-hidden>
          <ProductImage product={product} />
        </Link>
        <WishlistButton product={product} className="absolute top-3 right-3 z-10" />
      </div>

      <div className={`flex min-w-0 flex-1 flex-col ${isList ? "justify-between py-1" : "mt-3 gap-1"} items-center text-center`}>
        <div className="w-full space-y-1">
          <ProductDetails product={product} />
          {product.averageRating != null && !!product.reviewCount && (
            <p className="text-sm text-slate-500">
              <Stars rating={product.averageRating} /> ({product.reviewCount})
            </p>
          )}
          <ProductPrice price={product.price} />
        </div>
        <div className={`relative z-10 flex w-36 justify-center ${isList ? "mt-3" : "mt-auto pt-2"}`}>
          <AddToCartButton product={product} outline />
        </div>
      </div>
    </article>
  );
}
