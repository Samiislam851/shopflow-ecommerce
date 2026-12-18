import type { Metadata } from "next";
import { ProductListingPage } from "@/components/listing/ProductListingPage";
import { parseQuery } from "@/lib/products/query";
import { getProducts } from "@/lib/products/service";

export const metadata: Metadata = {
  title: "Products",
  description: "Browse, search and filter the ShopFlow catalogue.",
};

export default async function ProductsPage({ searchParams }: PageProps<"/products">) {
  const params = await searchParams;
  const query = parseQuery(params);

  // `?simulate=error` is a review aid for the error + retry state.
  const result = await getProducts(query, { simulateError: params.simulate === "error" });

  return <ProductListingPage result={result} />;
}
