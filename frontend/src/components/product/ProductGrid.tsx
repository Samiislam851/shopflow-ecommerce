import type { Product } from "@/lib/products/types";
import { ProductCard } from "./ProductCard";

interface ProductGridProps {
  products: Product[];
  /** Overrides the default grid columns. */
  className?: string;
}

export function ProductGrid({ products, className }: ProductGridProps) {
  return (
    <ul
      className={
        className ?? "grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4"
      }
    >
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
