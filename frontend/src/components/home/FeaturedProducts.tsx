import Link from "next/link";
import { ProductGrid } from "@/components/product/ProductGrid";
import { DEFAULT_QUERY } from "@/lib/products/query";
import { getProducts } from "@/lib/products/service";

export async function FeaturedProducts() {
  const { items } = await getProducts(DEFAULT_QUERY);

  return (
    <section aria-labelledby="featured-heading" className="mt-10">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 id="featured-heading" className="text-2xl font-bold text-slate-900">
          Featured products
        </h2>
        <Link href="/products" className="text-sm font-medium text-blue-600 hover:text-blue-700">
          View all
        </Link>
      </div>
      <ProductGrid
        products={items.slice(0, 10)}
        className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4 xl:grid-cols-5"
      />
    </section>
  );
}
