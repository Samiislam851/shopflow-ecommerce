"use client";

import Link from "next/link";
import { CategoryIcon } from "@/components/icons";
import { useProductQuery } from "@/hooks/use-product-query";
import type { Category } from "@/lib/products/categories";
import { buildHref, DEFAULT_QUERY } from "@/lib/products/query";
import { usePathname } from "next/navigation";

export function CategoryNavigation({ categories }: { categories: Category[] }) {
  const { query } = useProductQuery();
  const pathname = usePathname();
  const onListing = pathname === "/products";

  return (
    <nav aria-label="Product categories" className="mx-auto w-full max-w-[96rem] px-4 pt-6 sm:px-6 lg:px-10">
      <ul className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2 lg:overflow-visible">
        {categories.map((category) => {
          const active = onListing && query.category === category.id;
          return (
            <li key={category.id} className="shrink-0 lg:flex-1">
              <Link
                // Switching category keeps the search term but drops other filters.
                href={buildHref({ ...DEFAULT_QUERY, q: query.q, category: category.id })}
                aria-current={active ? "page" : undefined}
                className={`flex h-24 w-28 flex-col items-center justify-center gap-2 rounded-2xl border-2 text-xs font-medium transition-colors lg:w-full ${
                  active
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-transparent text-slate-600 hover:bg-slate-50"
                }`}
              >
                <CategoryIcon category={category.id} className="size-10" />
                {category.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
