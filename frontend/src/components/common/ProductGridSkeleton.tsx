/** Placeholder cards shown while a page of results is loading. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading products"
      className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-square rounded-3xl bg-slate-100" />
          <div className="mt-3 h-5 w-20 rounded bg-slate-100" />
          <div className="mt-2 h-4 w-full rounded bg-slate-100" />
          <div className="mt-1 h-4 w-2/3 rounded bg-slate-100" />
          <div className="mt-3 h-10 rounded-lg bg-slate-100" />
        </div>
      ))}
      <span className="sr-only">Loading products…</span>
    </div>
  );
}
