"use client";

import { useId, useState } from "react";
import type { Option } from "@/lib/products/options";

interface CheckboxFilterProps {
  label: string;
  options: Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
  /** Show only this many options until "Show more" is pressed. */
  visibleCount?: number;
}

/** Reusable list of checkboxes used by every multi-select filter. */
export function CheckboxFilter({
  label,
  options,
  selected,
  onChange,
  visibleCount,
}: CheckboxFilterProps) {
  const groupId = useId();
  const [showAll, setShowAll] = useState(false);

  const limit = !showAll && visibleCount ? visibleCount : options.length;
  // Never hide an option that is currently ticked.
  const visible = options.filter((o, i) => i < limit || selected.includes(o.value));
  const hiddenCount = options.length - visible.length;

  function toggle(value: string) {
    onChange(
      selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value],
    );
  }

  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <ul className="space-y-1">
        {visible.map((option) => {
          const id = `${groupId}-${option.value}`;
          return (
            <li key={option.value}>
              <label
                htmlFor={id}
                className="flex cursor-pointer items-center gap-2 rounded py-1 text-sm text-slate-600 hover:text-slate-900"
              >
                <input
                  id={id}
                  type="checkbox"
                  checked={selected.includes(option.value)}
                  onChange={() => toggle(option.value)}
                  className="size-4 cursor-pointer rounded border-slate-300 accent-blue-600"
                />
                {option.label}
              </label>
            </li>
          );
        })}
      </ul>
      {visibleCount && options.length > visibleCount && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="mt-1 rounded text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          {showAll ? "Show less" : `Show more${hiddenCount > 0 ? ` (${hiddenCount})` : ""}`}
        </button>
      )}
    </fieldset>
  );
}
