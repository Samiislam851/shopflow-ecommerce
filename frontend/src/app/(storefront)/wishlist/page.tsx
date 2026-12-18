import type { Metadata } from "next";
import { WishlistView } from "@/components/product/WishlistView";

export const metadata: Metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <div className="mx-auto max-w-[96rem] px-4 pt-6 pb-16 sm:px-6 lg:px-10">
      <h1 className="mb-6 text-3xl font-bold text-slate-900">Wishlist</h1>
      <WishlistView />
    </div>
  );
}
