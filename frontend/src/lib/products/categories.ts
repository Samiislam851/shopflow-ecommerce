import { CATALOG } from "./catalog";
import { formatCategoryLabel } from "@/lib/format";

export interface Category {
  id: string; // "all" or a category slug
  label: string;
  count: number;
}

/**
 * Categories are derived from the product data, in first-seen order, so the
 * navigation can never offer a category that has no products. When the backend
 * arrives this becomes a call to its categories endpoint.
 */
export function getCategories(): Category[] {
  const counts = new Map<string, number>();
  for (const product of CATALOG) {
    counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
  }
  return [
    { id: "all", label: "All", count: CATALOG.length },
    ...[...counts].map(([id, count]) => ({ id, label: formatCategoryLabel(id), count })),
  ];
}
