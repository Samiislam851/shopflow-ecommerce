/** Five stars, filled up to the rating (rounded to the nearest whole star). */
export function Stars({ rating }: { rating: number }) {
  const filled = Math.round(rating);
  return (
    <span role="img" aria-label={`${rating} out of 5`} className="text-amber-500">
      {"★".repeat(filled)}
      <span className="text-slate-300">{"★".repeat(5 - filled)}</span>
    </span>
  );
}
