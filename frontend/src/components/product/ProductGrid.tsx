import type { Product, ViewMode } from "@/lib/products/types";
import { ProductCard } from "./ProductCard";

interface ProductGridProps {
  products: Product[];
  layout?: ViewMode;
  /** Overrides the default grid columns. */
  className?: string;
}

export function ProductGrid({ products, layout = "grid", className }: ProductGridProps) {
  return (
    <ul
      className={
        layout === "list"
          ? "grid grid-cols-1 gap-6"
          : className ?? "grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4"
      }
    >
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} layout={layout} />
        </li>
      ))}
    </ul>
  );
}
