/** Category slug taken from the product data (e.g. "smartphones"). */
export type CategoryId = string;

/**
 * A product as the UI receives it. Almost everything is optional on purpose:
 * the backend may return incomplete records and the UI must degrade gracefully.
 */
export interface Product {
  id: string;
  category: CategoryId;
  name?: string | null;
  brand?: string | null;
  description?: string | null;
  /** Price in USD. `null`/`undefined` means "not available" (can't be bought). */
  price?: number | null;
  image?: string | null;
  /** Placeholder tint used while there is no image. */
  tint?: string | null;
  /** `undefined` = availability unknown. */
  inStock?: boolean;
  system?: string;
  condition?: string;
  screen?: string;
  memory?: string;
  battery?: string;
  camera?: string;
  network?: string;
  createdAt: string;
}

export type FacetKey =
  | "brand"
  | "system"
  | "condition"
  | "screen"
  | "memory"
  | "battery"
  | "camera"
  | "network";

export type SortId =
  | "featured"
  | "price-asc"
  | "price-desc"
  | "name-asc"
  | "newest";

export type ViewMode = "grid" | "list";

export interface ProductQuery {
  q: string;
  category: CategoryId; // "all" = no category filter
  facets: Record<FacetKey, string[]>;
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
