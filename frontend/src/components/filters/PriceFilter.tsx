"use client";

import { useId, useState } from "react";
import { MAX_INT } from "@/lib/products/options";

interface PriceFilterProps {
  minPrice: number | null;
  maxPrice: number | null;
  onChange: (range: { minPrice: number | null; maxPrice: number | null }) => void;
}

/** Whole taka from the input text, or null when empty or not a number. */
function toPrice(text: string): number | null {
  const n = Number(text);
  return text.trim() === "" || !Number.isFinite(n) ? null : Math.min(Math.max(Math.round(n), 0), MAX_INT);
}

/**
 * Min/max price. Typing stays local and is applied to the URL on blur or Enter, so the
 * results don't refetch on every key. The parent remounts this (via `key`) when the URL changes.
 */
export function PriceFilter({ minPrice, maxPrice, onChange }: PriceFilterProps) {
  const minId = useId();
  const maxId = useId();
  const [min, setMin] = useState(minPrice?.toString() ?? "");
  const [max, setMax] = useState(maxPrice?.toString() ?? "");

  function commit() {
    let lo = toPrice(min);
    let hi = toPrice(max);
    if (lo !== null && hi !== null && lo > hi) [lo, hi] = [hi, lo]; // the API rejects min > max
    if (lo !== minPrice || hi !== maxPrice) onChange({ minPrice: lo, maxPrice: hi });
  }

  const field = (id: string, label: string, value: string, set: (v: string) => void) => (
    <div className="flex-1">
      <label htmlFor={id} className="text-xs text-slate-500">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={MAX_INT}
        placeholder={label === "Min" ? "0" : "Any"}
        value={value}
        onChange={(e) => set(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-900"
      />
    </div>
  );

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-3">
        {field(minId, "Min", min, setMin)}
        {field(maxId, "Max", max, setMax)}
      </div>
      <p className="text-xs text-slate-400">Prices in taka (৳)</p>
    </div>
  );
}
