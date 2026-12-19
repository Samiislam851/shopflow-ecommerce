import { API_URL } from "./service";

export interface Category {
  id: string; // "all" or the category name
  label: string;
}

const ALL: Category = { id: "all", label: "All" };

/**
 * GET /products/categories: the names that have products, A to Z, with "All" first.
 * If the API is down this returns just "All" instead of throwing: it runs in the shared
 * layout, where an error would replace the whole page, and the page shows its own retry.
 */
export async function getCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_URL}/products/categories`, { cache: "no-store" });
    if (!res.ok) return [ALL];
    const names: string[] = await res.json();
    return [ALL, ...names.map((name) => ({ id: name, label: name }))];
  } catch {
    return [ALL];
  }
}
