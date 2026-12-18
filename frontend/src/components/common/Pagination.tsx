import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { buildHref } from "@/lib/products/query";
import type { ProductQuery } from "@/lib/products/types";

interface PaginationProps {
  query: ProductQuery;
  page: number;
  totalPages: number;
}

/** Page numbers to show: first, last, and a window around the current page. */
function pageWindow(page: number, total: number): (number | "gap")[] {
  const pages = new Set([1, total, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push("gap");
    result.push(p);
  });
  return result;
}

const base =
  "flex size-10 items-center justify-center rounded-lg text-sm font-medium transition-colors";

export function Pagination({ query, page, totalPages }: PaginationProps) {
  if (totalPages <= 1) return null;
  const href = (p: number) => buildHref({ ...query, page: p });

  return (
    <nav aria-label="Pagination" className="mt-8 flex justify-center">
      <ul className="flex items-center gap-1">
        <li>
          {page > 1 ? (
            <Link href={href(page - 1)} aria-label="Previous page" className={`${base} text-slate-700 hover:bg-slate-100`}>
              <ChevronLeftIcon className="size-5" />
            </Link>
          ) : (
            <span aria-hidden="true" className={`${base} text-slate-300`}>
              <ChevronLeftIcon className="size-5" />
            </span>
          )}
        </li>
        {pageWindow(page, totalPages).map((item, index) =>
          item === "gap" ? (
            <li key={`gap-${index}`} aria-hidden="true" className="px-1 text-slate-400">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={href(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                className={`${base} ${
                  item === page
                    ? "bg-blue-600 text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {item}
              </Link>
            </li>
          ),
        )}
        <li>
          {page < totalPages ? (
            <Link href={href(page + 1)} aria-label="Next page" className={`${base} text-slate-700 hover:bg-slate-100`}>
              <ChevronRightIcon className="size-5" />
            </Link>
          ) : (
            <span aria-hidden="true" className={`${base} text-slate-300`}>
              <ChevronRightIcon className="size-5" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
