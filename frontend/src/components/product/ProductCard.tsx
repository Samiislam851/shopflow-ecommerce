import Link from "next/link";
import type { Product } from "@/lib/products/types";
import { AddToCartButton } from "./AddToCartButton";
import { ProductDetails } from "./ProductDetails";
import { ProductImage } from "./ProductImage";
import { ProductPrice } from "./ProductPrice";
import { Stars } from "./Stars";
import { WishlistButton } from "./WishlistButton";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative">
        <Link href={`/products/${product.id}`} tabIndex={-1} aria-hidden>
          <ProductImage product={product} />
        </Link>
        <WishlistButton product={product} className="absolute top-3 right-3 z-10" />
      </div>

      <div className="mt-3 flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
        <div className="w-full space-y-1">
          <ProductDetails product={product} />
          {product.averageRating != null && !!product.reviewCount && (
            <p className="text-sm text-slate-500">
              <Stars rating={product.averageRating} /> ({product.reviewCount})
            </p>
          )}
          <ProductPrice price={product.price} />
        </div>
        <div className="relative z-10 mt-auto flex w-36 justify-center pt-2">
          <AddToCartButton product={product} outline />
        </div>
      </div>
    </article>
  );
}
