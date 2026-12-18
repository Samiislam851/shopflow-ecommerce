import { CATALOG } from "./catalog";
import { FACET_KEYS, PAGE_SIZE } from "./options";
import type { Product, ProductListResult, ProductQuery } from "./types";

/**
 * Product data access. Today it filters the in-memory mock catalogue; later
 * this is the single place that switches to `fetch(<backend>/products?...)`.
 * Pages only depend on the signature, not on where the data comes from.
 */

const MOCK_LATENCY_MS = 250;

function matchesSearch(product: Product, q: string): boolean {
  if (!q) return true;
  const haystack = `${product.name ?? ""} ${product.description ?? ""}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
}

function matches(product: Product, query: ProductQuery): boolean {
  if (query.category !== "all" && product.category !== query.category) return false;
  if (!matchesSearch(product, query.q)) return false;
  if (query.inStock && product.inStock !== true) return false;

  if (query.minPrice !== null || query.maxPrice !== null) {
    // Products without a price can't satisfy a price range.
    if (product.price == null) return false;
    if (query.minPrice !== null && product.price < query.minPrice) return false;
    if (query.maxPrice !== null && product.price > query.maxPrice) return false;
  }

  for (const key of FACET_KEYS) {
    const selected = query.facets[key];
    if (selected.length === 0) continue;
    const value =
      key === "brand" ? product.brand?.toLowerCase() : product[key];
    if (!value || !selected.includes(value)) return false;
  }
  return true;
}

function compare(a: Product, b: Product, sort: ProductQuery["sort"]): number {
  switch (sort) {
    case "price-asc":
    case "price-desc": {
      // Unpriced products always sink to the end.
      if (a.price == null && b.price == null) return 0;
      if (a.price == null) return 1;
      if (b.price == null) return -1;
      return sort === "price-asc" ? a.price - b.price : b.price - a.price;
    }
    case "name-asc":
      return (a.name ?? "~").localeCompare(b.name ?? "~");
    case "newest":
      return b.createdAt.localeCompare(a.createdAt);
    default:
      return 0; // featured = catalogue order
  }
}

export async function getProducts(
  query: ProductQuery,
  options: { simulateError?: boolean } = {},
): Promise<ProductListResult> {
  await new Promise((resolve) => setTimeout(resolve, MOCK_LATENCY_MS));
  if (options.simulateError) throw new Error("Simulated product service failure");

  const filtered = CATALOG.filter((p) => matches(p, query)).sort((a, b) =>
    compare(a, b, query.sort),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(query.page, totalPages);
  const start = (page - 1) * PAGE_SIZE;

  return {
    items: filtered.slice(start, start + PAGE_SIZE),
    total: filtered.length,
    page,
    pageSize: PAGE_SIZE,
    totalPages,
  };
}
