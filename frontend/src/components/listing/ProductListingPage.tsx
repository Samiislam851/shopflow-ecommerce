"use client";

import { useState } from "react";
import Link from "next/link";
import { Drawer } from "@/components/common/Drawer";
import { Pagination } from "@/components/common/Pagination";
import { primaryButton, secondaryButton, StateMessage } from "@/components/common/StateMessage";
import { FilterSidebar } from "@/components/filters/FilterSidebar";
import { ProductGrid } from "@/components/product/ProductGrid";
import { useProductQuery } from "@/hooks/use-product-query";
import { countActiveFilters } from "@/lib/products/query";
import type { ProductListResult } from "@/lib/products/types";
import { ListingToolbar } from "./ListingToolbar";

/**
 * Client shell for the listing. The server page fetches `result` for the URL's
 * query; this component owns the interactions (filters, sort, view) and turns
 * them back into URL changes.
 */
export function ProductListingPage({ result }: { result: ProductListResult }) {
  const { query, update, clearAllFilters, isPending } = useProductQuery();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount = countActiveFilters(query);

  const sidebar = (
    <FilterSidebar query={query} onChange={update} onClear={clearAllFilters} />
  );

  return (
    <div className="mx-auto max-w-[96rem] px-4 pt-6 pb-16 sm:px-6 lg:px-10">
      <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <h1 className="hidden text-3xl font-bold text-slate-900 lg:block">Filter</h1>
        <ListingToolbar
          query={query}
          onChange={update}
          onOpenFilters={() => setFiltersOpen(true)}
          activeFilterCount={activeFilterCount}
        />

        <aside aria-label="Product filters" className="hidden self-start lg:sticky lg:top-24 lg:block">
          {sidebar}
        </aside>

        <section aria-label="Products" aria-busy={isPending}>
          <p className="mb-4 text-sm text-slate-500" role="status" aria-live="polite">
            {result.total === 0
              ? "No products found"
              : `Showing ${(result.page - 1) * result.pageSize + 1}–${(result.page - 1) * result.pageSize + result.items.length} of ${result.total} products${
                  query.q ? ` for “${query.q}”` : ""
                }`}
          </p>

          <div className={`transition-opacity ${isPending ? "opacity-50" : ""}`}>
            {result.items.length === 0 ? (
              <StateMessage
                variant="empty"
                title="No products match your search"
                description="Try a different search term, or remove some filters to see more results."
              >
                {activeFilterCount > 0 && (
                  <button type="button" onClick={clearAllFilters} className={primaryButton}>
                    Clear filters
                  </button>
                )}
                <Link href="/products" className={secondaryButton}>
                  Reset everything
                </Link>
              </StateMessage>
            ) : (
              <>
                <ProductGrid products={result.items} layout={query.view} />
                <Pagination query={query} page={result.page} totalPages={result.totalPages} />
              </>
            )}
          </div>
        </section>
      </div>

      <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters" side="left">
        <div className="p-4">{sidebar}</div>
      </Drawer>
    </div>
  );
}
