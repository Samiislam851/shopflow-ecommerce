"use client";

import { useState } from "react";
import { countActiveFilters } from "@/lib/products/query";
import type { ProductQuery } from "@/lib/products/types";
import { CheckboxFilter } from "./CheckboxFilter";
import { FilterSection } from "./FilterSection";
import { PriceFilter } from "./PriceFilter";

interface FilterSidebarProps {
  query: ProductQuery;
  onChange: (patch: Partial<ProductQuery>) => void;
  onClear: () => void;
}

const DEFAULT_EXPANDED: Record<string, boolean> = { price: true, availability: true };

/** Presentational: receives the query and reports changes. Used on the page and in the mobile drawer. */
export function FilterSidebar({ query, onChange, onClear }: FilterSidebarProps) {
  const [expanded, setExpanded] = useState(DEFAULT_EXPANDED);
  const activeCount = countActiveFilters(query);

  const toggleSection = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="divide-y divide-slate-200 rounded-3xl bg-slate-50 px-5 py-2">
      <div className="flex items-center justify-between py-3">
        <p className="text-sm text-slate-500" aria-live="polite">
          {activeCount === 0 ? "No filters applied" : `${activeCount} filter${activeCount > 1 ? "s" : ""} applied`}
        </p>
        <button
          type="button"
          onClick={onClear}
          disabled={activeCount === 0}
          className="rounded text-sm font-medium text-blue-600 hover:text-blue-700 disabled:cursor-not-allowed disabled:text-slate-300"
        >
          Clear all
        </button>
      </div>

      <FilterSection title="Price" expanded={expanded.price} onToggle={() => toggleSection("price")}>
        <PriceFilter
          key={`${query.minPrice}-${query.maxPrice}`}
          minPrice={query.minPrice}
          maxPrice={query.maxPrice}
          onChange={onChange}
        />
      </FilterSection>

      <FilterSection
        title="Availability"
        expanded={expanded.availability}
        onToggle={() => toggleSection("availability")}
      >
        <CheckboxFilter
          label="Availability"
          options={[{ value: "1", label: "In stock only" }]}
          selected={query.inStock ? ["1"] : []}
          onChange={(v) => onChange({ inStock: v.includes("1") })}
        />
      </FilterSection>
    </div>
  );
}
