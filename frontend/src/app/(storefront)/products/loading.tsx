import { ProductGridSkeleton } from "@/components/common/ProductGridSkeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-[96rem] px-4 pt-6 pb-16 sm:px-6 lg:px-10">
      <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="hidden h-9 w-24 animate-pulse rounded bg-slate-100 lg:block" />
        <div className="h-10 animate-pulse rounded bg-slate-100" />
        <div className="hidden h-[34rem] animate-pulse rounded-3xl bg-slate-50 lg:block" />
        <ProductGridSkeleton count={8} />
      </div>
    </div>
  );
}
