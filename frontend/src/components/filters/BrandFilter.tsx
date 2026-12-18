"use client";

import { useId, useState } from "react";
import { SearchIcon } from "@/components/icons";
import { BRAND_OPTIONS } from "@/lib/products/options";
import { CheckboxFilter } from "./CheckboxFilter";

interface BrandFilterProps {
  selected: string[];
  onChange: (selected: string[]) => void;
}

/** Checkbox list with a small search box to narrow down long brand lists. */
export function BrandFilter({ selected, onChange }: BrandFilterProps) {
  const inputId = useId();
  const [term, setTerm] = useState("");

  const needle = term.trim().toLowerCase();
  const options = needle
    ? BRAND_OPTIONS.filter((o) => o.label.toLowerCase().includes(needle))
    : BRAND_OPTIONS;

  return (
    <div className="space-y-2">
      <div className="relative">
        <label htmlFor={inputId} className="sr-only">
          Search brands
        </label>
        <input
          id={inputId}
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search"
          className="h-8 w-full rounded-md border border-slate-200 bg-white pr-8 pl-2 text-sm placeholder:text-slate-400"
        />
        <SearchIcon className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-slate-400" />
      </div>
      {options.length === 0 ? (
        <p className="text-sm text-slate-500">No brands match “{term}”.</p>
      ) : (
        <CheckboxFilter
          label="Brands"
          options={options}
          selected={selected}
          onChange={onChange}
          visibleCount={needle ? undefined : 5}
        />
      )}
    </div>
  );
}
