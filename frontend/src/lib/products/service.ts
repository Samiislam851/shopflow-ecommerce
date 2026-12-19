import { PAGE_SIZE } from "./options";
import type { Product, ProductDetail, ProductListResult, ProductQuery, Review } from "./types";

/** Backend base URL. Products are fetched on the server, so no CORS setup is needed. */
export const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000/api/v1";

/** A product as the backend sends it (see "Products API" in the backend README). */
interface ApiProduct {
  id: number;
  name: string;
  description: string | null;
  category: string | null;
  brand: string | null;
  price: number;
  stock: number;
  image_url: string | null;
  average_rating: number | null;
  review_count: number;
  created_at: string;
}

export function toProduct(p: ApiProduct): Product {
  return {
    id: String(p.id),
    name: p.name,
    description: p.description,
    category: p.category ?? "",
    brand: p.brand,
    price: p.price,
    image: p.image_url,
    inStock: p.stock > 0,
    averageRating: p.average_rating,
    reviewCount: p.review_count,
    createdAt: p.created_at,
  };
}

/** GET /products. Throws on any failure, which the route's error page turns into a retry state. */
export async function getProducts(
  query: ProductQuery,
  options: { simulateError?: boolean } = {},
): Promise<ProductListResult> {
  if (options.simulateError) throw new Error("Simulated product service failure");

  const params = new URLSearchParams({
    sort: query.sort,
    page: String(query.page),
    page_size: String(PAGE_SIZE),
  });
  if (query.q) params.set("q", query.q);
  if (query.category !== "all") params.set("category", query.category);
  if (query.minPrice !== null) params.set("min_price", String(query.minPrice));
  if (query.maxPrice !== null) params.set("max_price", String(query.maxPrice));
  if (query.inStock) params.set("in_stock", "true");

  const res = await fetch(`${API_URL}/products?${params}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Products request failed (${res.status})`);
  const data = await res.json();

  return {
    items: (data.items as ApiProduct[]).map(toProduct),
    total: data.total,
    page: data.page,
    pageSize: data.page_size,
    totalPages: data.total_pages,
  };
}

/**
 * The list returns small thumbnails. Both image hosts serve the same picture in a
 * larger size when the size in the URL changes (Rokomari 130X186 -> 260X372,
 * Startech 228x228 -> 500x500), so the product page asks for those.
 */
function largeImage(url: string): string {
  return url.replace("/130X186/", "/260X372/").replace("-228x228.", "-500x500.");
}

/** GET /products/{id}. Returns null when the product doesn't exist, so the page can show a 404. */
export async function getProduct(id: string): Promise<ProductDetail | null> {
  if (!/^\d{1,10}$/.test(id)) return null;
  const res = await fetch(`${API_URL}/products/${id}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Product request failed (${res.status})`);
  const data = await res.json();

  const product = toProduct(data);
  return {
    ...product,
    image: product.image && largeImage(product.image),
    images: data.images.map((i: { url: string; variant_id: number | null }) => ({
      url: largeImage(i.url),
      variantId: i.variant_id,
    })),
    variants: data.variants,
    averageRating: data.average_rating,
    reviewCount: data.review_count,
    wishlistCount: data.wishlist_count,
  };
}

/** GET /products/{id}/reviews, newest first (the backend's largest page). */
export async function getReviews(id: string): Promise<Review[]> {
  const res = await fetch(`${API_URL}/products/${id}/reviews?page_size=50`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Reviews request failed (${res.status})`);
  const data = await res.json();
  return data.items.map((r: { id: number; author: string; rating: number; comment: string | null; created_at: string }) => ({
    id: r.id,
    author: r.author,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.created_at,
  }));
}
