"use client";

import { useId } from "react";
import { ChevronDownIcon } from "@/components/icons";
import { SORT_OPTIONS } from "@/lib/products/options";
import type { SortId } from "@/lib/products/types";

interface SortDropdownProps {
  value: SortId;
  onChange: (sort: SortId) => void;
}

/** Native <select>: keyboard accessible and uses the OS picker on mobile. */
export function SortDropdown({ value, onChange }: SortDropdownProps) {
  const id = useId();
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        Sort products
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as SortId)}
        className="h-10 cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white pr-9 pl-3 text-sm text-slate-700 hover:border-slate-300"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}
