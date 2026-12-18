import type { Metadata } from "next";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[96rem] px-4 pt-6 pb-16 sm:px-6 lg:px-10">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Cart" }]} />
      <h1 className="mt-3 mb-6 text-3xl font-bold text-slate-900">Your cart</h1>
      <CartView />
    </div>
  );
}
