import Link from "next/link";
import type { Product, ViewMode } from "@/lib/products/types";
import { AddToCartButton } from "./AddToCartButton";
import { ProductDetails } from "./ProductDetails";
import { ProductImage } from "./ProductImage";
import { ProductPrice } from "./ProductPrice";
import { WishlistButton } from "./WishlistButton";

interface ProductCardProps {
  product: Product;
  layout?: ViewMode;
}

export function ProductCard({ product, layout = "grid" }: ProductCardProps) {
  const isList = layout === "list";

  return (
    <article className={isList ? "flex gap-4 sm:gap-6" : "flex h-full flex-col"}>
      <div className={`relative ${isList ? "w-32 shrink-0 sm:w-48" : ""}`}>
        <Link href={`/products/${product.id}`} tabIndex={-1} aria-hidden>
          <ProductImage product={product} />
        </Link>
        <WishlistButton product={product} className="absolute top-3 right-3" />
      </div>

      <div className={`flex min-w-0 flex-1 flex-col ${isList ? "justify-between py-1" : "mt-3 gap-1"}`}>
        <div className="space-y-1">
          <ProductPrice price={product.price} />
          <ProductDetails product={product} showDescription={isList} />
        </div>
        <div className={`flex justify-center ${isList ? "mt-3 max-w-xs" : "mt-auto pt-2"}`}>
          <AddToCartButton product={product} />
        </div>
      </div>
    </article>
  );
}
