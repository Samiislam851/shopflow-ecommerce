"use client";

import { GridIcon, ListIcon } from "@/components/icons";
import type { ViewMode } from "@/lib/products/types";

interface ViewToggleProps {
  value: ViewMode;
  onChange: (view: ViewMode) => void;
}

const VIEWS = [
  { id: "grid", label: "Grid view", Icon: GridIcon },
  { id: "list", label: "List view", Icon: ListIcon },
] as const;

export function ViewToggle({ value, onChange }: ViewToggleProps) {
  return (
    <div role="group" aria-label="Product layout" className="flex items-center gap-1">
      {VIEWS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-label={label}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`rounded-lg p-2 transition-colors ${
            value === id
              ? "bg-blue-50 text-blue-700"
              : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          }`}
        >
          <Icon className="size-5" />
        </button>
      ))}
    </div>
  );
}
