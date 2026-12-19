export default function Loading() {
  return (
    <div className="mx-auto max-w-[96rem] px-4 pt-6 pb-16 sm:px-6 lg:px-10">
      <div className="h-5 w-64 animate-pulse rounded bg-slate-100" />
      <div className="mt-6 grid gap-8 md:grid-cols-2 lg:gap-14">
        <div className="aspect-square animate-pulse rounded-2xl bg-slate-100" />
        <div className="space-y-4">
          <div className="h-9 w-3/4 animate-pulse rounded bg-slate-100" />
          <div className="h-8 w-32 animate-pulse rounded bg-slate-100" />
          <div className="h-24 animate-pulse rounded bg-slate-50" />
        </div>
      </div>
    </div>
  );
}
