const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPrice(value: number): string {
  return currency.format(value);
}

export const FALLBACK_NAME = "Unnamed product";

/** "smartphones" -> "Smartphones". Category names come from the product data. */
export function formatCategoryLabel(slug: string): string {
  if (slug === "all") return "All";
  const text = slug.replace(/-/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
