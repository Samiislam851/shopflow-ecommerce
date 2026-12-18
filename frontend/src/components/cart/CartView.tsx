"use client";

import Link from "next/link";
import { primaryButton, secondaryButton, StateMessage } from "@/components/common/StateMessage";
import { MinusIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { ProductImage } from "@/components/product/ProductImage";
import {
  clearCart,
  removeFromCart,
  setCartQuantity,
  useCart,
  type CartLine,
} from "@/hooks/use-cart";
import { FALLBACK_NAME, formatPrice } from "@/lib/format";

const stepper =
  "flex size-9 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-300";

function CartRow({ line }: { line: CartLine }) {
  const { product, quantity } = line;
  const name = product.name ?? FALLBACK_NAME;
  const unit = product.price ?? 0;

  return (
    <li className="flex gap-4 py-5 sm:gap-6">
      <div className="w-24 shrink-0 sm:w-32">
        <ProductImage product={product} sizes="128px" className="rounded-2xl" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="line-clamp-2 font-medium text-slate-900">{name}</p>
          <p className="mt-1 text-sm text-slate-500">{formatPrice(unit)} each</p>
          {product.inStock === false && (
            <p className="mt-1 text-xs font-medium text-red-600">No longer in stock</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-6 sm:justify-end">
          <div
            role="group"
            aria-label={`Quantity for ${name}`}
            className="flex items-center overflow-hidden rounded-lg border border-slate-200"
          >
            <button
              type="button"
              aria-label={quantity === 1 ? `Remove ${name}` : "Decrease quantity"}
              onClick={() => setCartQuantity(product.id, quantity - 1)}
              className={stepper}
            >
              <MinusIcon className="size-4" />
            </button>
            <span className="w-10 text-center text-sm font-medium" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setCartQuantity(product.id, quantity + 1)}
              disabled={quantity >= 99}
              className={stepper}
            >
              <PlusIcon className="size-4" />
            </button>
          </div>

          <p className="w-24 text-right font-semibold text-slate-900">{formatPrice(unit * quantity)}</p>

          <button
            type="button"
            aria-label={`Remove ${name} from cart`}
            onClick={() => removeFromCart(product.id)}
            className="rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            <TrashIcon className="size-5" />
          </button>
        </div>
      </div>
    </li>
  );
}

export function CartView() {
  const { lines, count, subtotal } = useCart();

  if (lines.length === 0) {
    return (
      <StateMessage
        variant="empty"
        title="Your cart is empty"
        description="Products you add will show up here, and stay after a refresh."
      >
        <Link href="/products" className={primaryButton}>
          Browse products
        </Link>
      </StateMessage>
    );
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-label="Cart items">
        <ul className="divide-y divide-slate-100 border-y border-slate-100">
          {lines.map((line) => (
            <CartRow key={line.product.id} line={line} />
          ))}
        </ul>
        <button
          type="button"
          onClick={clearCart}
          className="mt-4 rounded text-sm font-medium text-slate-500 hover:text-red-600"
        >
          Clear cart
        </button>
      </section>

      <aside aria-label="Order summary" className="rounded-3xl bg-slate-50 p-6 lg:sticky lg:top-24">
        <h2 className="text-lg font-semibold text-slate-900">Order summary</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-600">Items</dt>
            <dd className="font-medium text-slate-900">{count}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-3 text-base">
            <dt className="font-semibold text-slate-900">Subtotal</dt>
            <dd className="text-xl font-bold text-slate-900">{formatPrice(subtotal)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-slate-500">
          Your cart is saved in this browser: it stays after a refresh, but it is not shared with
          other devices. Payment and shipping are not part of ShopFlow.
        </p>
        <Link href="/products" className={`${secondaryButton} mt-5 w-full`}>
          Continue shopping
        </Link>
      </aside>
    </div>
  );
}
