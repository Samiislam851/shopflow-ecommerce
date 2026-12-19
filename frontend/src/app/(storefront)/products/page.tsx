import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProductListingPage } from "@/components/listing/ProductListingPage";
import { buildHref, parseQuery } from "@/lib/products/query";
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

  // A stale or hand-edited link can point past the last page. Send it to the last page
  // instead of showing an empty list that has no way back.
  if (result.items.length === 0 && result.total > 0) {
    redirect(buildHref({ ...query, page: result.totalPages }));
  }

  return <ProductListingPage result={result} />;
}
