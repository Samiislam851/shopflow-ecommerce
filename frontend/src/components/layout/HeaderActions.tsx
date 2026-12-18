"use client";

import Link from "next/link";
import { CartIcon, HeartIcon, UserIcon } from "@/components/icons";
import { useCart } from "@/hooks/use-cart";
import { useWishlist } from "@/hooks/use-wishlist";

const iconButton =
  "relative rounded-full p-2 text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700";

function Badge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute top-0 right-0 flex min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] leading-4 font-semibold text-white"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function HeaderActions() {
  const wishlist = useWishlist();
  const cart = useCart();

  return (
    <div className="flex items-center gap-1">
      <Link href="/wishlist" aria-label={`Wishlist, ${wishlist.count} saved`} className={iconButton}>
        <HeartIcon className="size-6" />
        <Badge count={wishlist.count} />
      </Link>
      <Link
        href="/cart"
        aria-label={`Cart, ${cart.count} item${cart.count === 1 ? "" : "s"}`}
        className={iconButton}
      >
        <CartIcon className="size-6" />
        <Badge count={cart.count} />
      </Link>
      {/* Accounts arrive with the backend; kept visible so the layout is final. */}
      <button
        type="button"
        disabled
        title="Sign in is coming soon"
        aria-label="Account (sign in is coming soon)"
        className={`${iconButton} disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-slate-600`}
      >
        <UserIcon className="size-6" />
      </button>
    </div>
  );
}
