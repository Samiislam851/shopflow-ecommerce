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
  brand?: string | null;
  /** Price in whole taka. `null`/`undefined` means "not available" (can't be bought). */
  price?: number | null;
  image?: string | null;
  /** Placeholder tint used while there is no image. */
  tint?: string | null;
  /** `undefined` = availability unknown. */
  inStock?: boolean;
  /** Average review rating; `null`/missing = no reviews yet. */
  averageRating?: number | null;
  reviewCount?: number;
  createdAt: string;
}

/** A product on the wishlist: when it was saved and how many users (you included) saved it. */
export interface SavedProduct extends Product {
  addedAt?: string;
  wishlistCount?: number;
}

export interface ProductImageData {
  url: string;
  /** `null` = shown for every variant. */
  variantId: number | null;
}

export interface ProductVariant {
  id: number;
  name: string;
  color: string | null;
  /** Whole taka, already resolved by the backend. */
  price: number;
  stock: number;
}

/** A single product page: the product plus its gallery, variants and rating summary. */
export interface ProductDetail extends Product {
  images: ProductImageData[];
  variants: ProductVariant[];
  averageRating: number | null;
  reviewCount: number;
  /** How many customers have it on their wishlist (0 or missing = nobody). */
  wishlistCount?: number;
}

export interface Review {
  id: number;
  /** Already masked by the backend, e.g. "si***". */
  author: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

/** Same values as the backend's `sort` parameter. */
export type SortId = "newest" | "price_asc" | "price_desc" | "name_asc";

export interface ProductQuery {
  q: string;
  category: CategoryId; // "all" = no category filter
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean;
  sort: SortId;
  page: number;
}

export interface ProductListResult {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
