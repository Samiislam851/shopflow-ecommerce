"use client";

import { useId, useRef, useState } from "react";
import { PRICE_MAX, PRICE_MIN, PRICE_STEP } from "@/lib/products/options";
import { RangeFilter } from "./RangeFilter";

interface PriceFilterProps {
  minPrice: number | null;
  maxPrice: number | null;
  onChange: (range: { minPrice: number | null; maxPrice: number | null }) => void;
}

/**
 * Min/max price. Edits stay local while dragging or typing and are applied to
 * the URL on release/blur/Enter, so the results don't refetch on every pixel.
 * The parent remounts this (via `key`) when the URL values change.
 */
export function PriceFilter({ minPrice, maxPrice, onChange }: PriceFilterProps) {
  const fromId = useId();
  const toId = useId();
  const [range, setRange] = useState<[number, number]>([
    minPrice ?? PRICE_MIN,
    maxPrice ?? PRICE_MAX,
  ]);
  const lastApplied = useRef(`${range[0]}-${range[1]}`);

  function commit(next: [number, number] = range) {
    const key = `${next[0]}-${next[1]}`;
    if (key === lastApplied.current) return;
    lastApplied.current = key;
    onChange({
      minPrice: next[0] <= PRICE_MIN ? null : next[0],
      maxPrice: next[1] >= PRICE_MAX ? null : next[1],
    });
  }

  function setBound(index: 0 | 1, raw: string) {
    const parsed = raw === "" ? (index === 0 ? PRICE_MIN : PRICE_MAX) : Number(raw);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(Math.max(Math.round(parsed), PRICE_MIN), PRICE_MAX);
    setRange(index === 0 ? [Math.min(clamped, range[1]), range[1]] : [range[0], Math.max(clamped, range[0])]);
  }

  const inputClass =
    "h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-900";

  return (
    <div className="space-y-3">
      <RangeFilter
        min={PRICE_MIN}
        max={PRICE_MAX}
        step={PRICE_STEP}
        value={range}
        onChange={setRange}
        onCommit={() => commit()}
        minLabel="Minimum price"
        maxLabel="Maximum price"
      />
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <label htmlFor={fromId} className="text-xs text-slate-500">
            From
          </label>
          <input
            id={fromId}
            type="number"
            inputMode="numeric"
            min={PRICE_MIN}
            max={PRICE_MAX}
            step={PRICE_STEP}
            value={range[0]}
            onChange={(e) => setBound(0, e.target.value)}
            onBlur={() => commit()}
            onKeyDown={(e) => e.key === "Enter" && commit()}
            className={inputClass}
          />
        </div>
        <div className="flex-1">
          <label htmlFor={toId} className="text-xs text-slate-500">
            To
          </label>
          <input
            id={toId}
            type="number"
            inputMode="numeric"
            min={PRICE_MIN}
            max={PRICE_MAX}
            step={PRICE_STEP}
            value={range[1]}
            onChange={(e) => setBound(1, e.target.value)}
            onBlur={() => commit()}
            onKeyDown={(e) => e.key === "Enter" && commit()}
            className={inputClass}
          />
        </div>
      </div>
      <p className="text-xs text-slate-400">Prices in USD</p>
    </div>
  );
}
