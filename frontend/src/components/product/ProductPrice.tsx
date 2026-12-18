import { formatPrice } from "@/lib/format";

export function ProductPrice({
  price,
  className = "",
}: {
  price?: number | null;
  className?: string;
}) {
  if (price == null) {
    return <p className={`text-sm font-medium text-slate-500 ${className}`}>Price unavailable</p>;
  }
  return <p className={`text-lg font-bold sm:text-xl text-slate-900 ${className}`}>{formatPrice(price)}</p>;
}
