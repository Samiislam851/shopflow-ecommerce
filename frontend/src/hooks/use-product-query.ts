"use client";

import { useCallback, useMemo, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { buildHref, clearFilters, parseQuery } from "@/lib/products/query";
import type { ProductQuery } from "@/lib/products/types";

/**
 * The listing state (search, filters, sort, page, view) lives in the URL, so
 * it survives refresh, back/forward and can be shared as a link. Changing it
 * navigates; the server component re-renders with the new results.
 */
export function useProductQuery() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const query = useMemo(() => parseQuery(searchParams), [searchParams]);

  const update = useCallback(
    (patch: Partial<ProductQuery>) => {
      // Any change other than paging sends the customer back to page 1.
      const next: ProductQuery = { ...query, page: 1, ...patch };
      startTransition(() => {
        router.push(buildHref(next), { scroll: false });
      });
    },
    [query, router],
  );

  const clearAllFilters = useCallback(() => {
    startTransition(() => {
      router.push(buildHref(clearFilters(query)), { scroll: false });
    });
  }, [query, router]);

  return { query, update, clearAllFilters, isPending };
}
