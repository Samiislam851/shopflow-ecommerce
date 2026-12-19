import { MAX_INT, SORT_OPTIONS } from "./options";
import type { ProductQuery, SortId, ViewMode } from "./types";

type ParamSource = Pick<URLSearchParams, "get" | "getAll">;
type RawSearchParams = Record<string, string | string[] | undefined>;

const MAX_QUERY_LENGTH = 100;

export const DEFAULT_QUERY: ProductQuery = {
  q: "",
  category: "all",
  minPrice: null,
  maxPrice: null,
  inStock: false,
  sort: "newest",
  page: 1,
  view: "grid",
};

function toSource(raw: ParamSource | RawSearchParams): ParamSource {
  if (typeof (raw as ParamSource).get === "function") return raw as ParamSource;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw as RawSearchParams)) {
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else if (value !== undefined) params.set(key, value);
  }
  return params;
}

function parsePrice(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(Math.max(Math.round(n), 0), MAX_INT);
}

/**
 * Turns any URL search params into a valid query. Unknown or malformed values
 * fall back to defaults, so hand-edited URLs can never break the page.
 */
export function parseQuery(raw: ParamSource | RawSearchParams): ProductQuery {
  const source = toSource(raw);

  const category = source.get("category");
  const sort = source.get("sort");
  const view = source.get("view");
  const page = Number.parseInt(source.get("page") ?? "1", 10);

  let minPrice = parsePrice(source.get("minPrice"));
  let maxPrice = parsePrice(source.get("maxPrice"));
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  return {
    q: (source.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH),
    // Unknown names are allowed (they simply match nothing); only the length is checked.
    category: category && category.length <= MAX_QUERY_LENGTH ? category : "all",
    minPrice,
    maxPrice,
    inStock: source.get("inStock") === "1",
    sort: SORT_OPTIONS.some((s) => s.id === sort)
      ? (sort as SortId)
      : DEFAULT_QUERY.sort,
    page: Number.isFinite(page) && page > 0 ? Math.min(page, MAX_INT) : 1,
    view: (view === "list" ? "list" : "grid") satisfies ViewMode,
  };
}

/** Serialises a query, leaving out anything that equals its default. */
export function buildSearchParams(query: ProductQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category !== "all") params.set("category", query.category);
  if (query.minPrice !== null) params.set("minPrice", String(query.minPrice));
  if (query.maxPrice !== null) params.set("maxPrice", String(query.maxPrice));
  if (query.inStock) params.set("inStock", "1");
  if (query.sort !== DEFAULT_QUERY.sort) params.set("sort", query.sort);
  if (query.page > 1) params.set("page", String(query.page));
  if (query.view !== DEFAULT_QUERY.view) params.set("view", query.view);
  return params;
}

export function buildHref(query: ProductQuery, path = "/products"): string {
  const qs = buildSearchParams(query).toString();
  return qs ? `${path}?${qs}` : path;
}

export function countActiveFilters(query: ProductQuery): number {
  let count = 0;
  if (query.minPrice !== null || query.maxPrice !== null) count += 1;
  if (query.inStock) count += 1;
  return count;
}

/** Resets every filter but keeps search, category, sort and view. */
export function clearFilters(query: ProductQuery): ProductQuery {
  return {
    ...query,
    minPrice: null,
    maxPrice: null,
    inStock: false,
    page: 1,
  };
}
