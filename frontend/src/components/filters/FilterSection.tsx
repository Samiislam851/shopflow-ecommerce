"use client";

import { useId, type ReactNode } from "react";
import { ChevronDownIcon } from "@/components/icons";

interface FilterSectionProps {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** Collapsible group in the filter sidebar. */
export function FilterSection({ title, expanded, onToggle, children }: FilterSectionProps) {
  const panelId = useId();
  return (
    <section className="py-3">
      <h3>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex w-full items-center justify-between rounded py-1 text-sm font-semibold text-slate-900"
        >
          {title}
          <ChevronDownIcon
            className={`size-4 text-slate-500 transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>
      </h3>
      <div id={panelId} hidden={!expanded} className="mt-2">
        {children}
      </div>
    </section>
  );
}
