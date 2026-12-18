import { Suspense } from "react";
import { ProductGridSkeleton } from "@/components/common/ProductGridSkeleton";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { HomeBanner } from "@/components/home/HomeBanner";

export default function Home() {
  return (
    <div className="mx-auto max-w-[96rem] px-4 pt-4 pb-16 sm:px-6 lg:px-10">
      <HomeBanner />
      <Suspense fallback={<ProductGridSkeleton count={8} />}>
        <FeaturedProducts />
      </Suspense>
    </div>
  );
}
