/** "3 users want it": how many users have the product on their wishlist. Nothing when nobody does. */
export function WishlistCount({ count = 0 }: { count?: number }) {
  if (count < 1) return null;
  return (
    <p className="text-sm text-slate-600">
      {count} {count === 1 ? "user wants" : "users want"} it
    </p>
  );
}
