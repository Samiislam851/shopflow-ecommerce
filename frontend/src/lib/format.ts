const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
});

/** Prices are whole taka, e.g. "৳20,500". */
export function formatPrice(value: number): string {
  return currency.format(value);
}

export const FALLBACK_NAME = "Unnamed product";
