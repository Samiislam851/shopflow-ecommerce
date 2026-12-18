"use client";

import { Breadcrumb } from "@/components/common/Breadcrumb";
import { SortDropdown } from "@/components/common/SortDropdown";
import { ViewToggle } from "@/components/common/ViewToggle";
import { FilterIcon } from "@/components/icons";
import { formatCategoryLabel } from "@/lib/format";
import type { ProductQuery } from "@/lib/products/types";

interface ListingToolbarProps {
  query: ProductQuery;
  onChange: (patch: Partial<ProductQuery>) => void;
  onOpenFilters: () => void;
  activeFilterCount: number;
}

export function ListingToolbar({
  query,
  onChange,
  onOpenFilters,
  activeFilterCount,
}: ListingToolbarProps) {

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          query.category === "all"
            ? { label: "All products" }
            : { label: "All products", href: "/products" },
          ...(query.category === "all" ? [] : [{ label: formatCategoryLabel(query.category) }]),
        ]}
      />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenFilters}
          className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 hover:border-slate-300 lg:hidden"
        >
          <FilterIcon className="size-4" />
          Filters
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-blue-600 px-1.5 text-xs leading-5 font-semibold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
        <SortDropdown value={query.sort} onChange={(sort) => onChange({ sort })} />
        <ViewToggle value={query.view} onChange={(view) => onChange({ view, page: query.page })} />
      </div>
    </div>
  );
}
