import { Suspense, type ReactNode } from "react";
import { CategoryNavigation } from "@/components/layout/CategoryNavigation";
import { Header } from "@/components/layout/Header";
import { WishlistNotice } from "@/components/product/WishlistNotice";
import { getCategories } from "@/lib/products/categories";

async function Categories() {
  return <CategoryNavigation categories={await getCategories()} />;
}

/** Shared chrome for every storefront page: header and categories. */
export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to products
      </a>
      {/* These read the URL (useSearchParams), so they sit behind Suspense. */}
      <Suspense fallback={<div className="h-[73px] border-b border-slate-100" />}>
        <Header />
      </Suspense>
      <Suspense fallback={<div className="h-32" />}>
        <Categories />
      </Suspense>
      <main id="main" className="flex-1">
        {children}
      </main>
      <WishlistNotice />
    </>
  );
}
