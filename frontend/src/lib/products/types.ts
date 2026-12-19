/** Category name from the backend (e.g. "Wearable Technologies"). */
export type CategoryId = string;

/**
 * A product as the UI receives it. Almost everything is optional on purpose:
 * the backend may return incomplete records and the UI must degrade gracefully.
 */
export interface Product {
  id: string;
  /** Category name as the backend sends it (empty when the product has none). */
  category: CategoryId;
  name?: string | null;
  description?: string | null;
  /** Price in whole taka. `null`/`undefined` means "not available" (can't be bought). */
  price?: number | null;
  image?: string | null;
  /** Placeholder tint used while there is no image. */
  tint?: string | null;
  /** `undefined` = availability unknown. */
  inStock?: boolean;
  createdAt: string;
}

/** Same values as the backend's `sort` parameter. */
export type SortId = "newest" | "price_asc" | "price_desc" | "name_asc";

export type ViewMode = "grid" | "list";

export interface ProductQuery {
  q: string;
  category: CategoryId; // "all" = no category filter
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean;
  sort: SortId;
  page: number;
  view: ViewMode;
}

export interface ProductListResult {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
