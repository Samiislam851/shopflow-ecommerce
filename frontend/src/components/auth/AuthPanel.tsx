import { AuthIllustration } from "./AuthIllustration";

/** Decorative right-hand side of the auth pages. Hidden on small screens. */
export function AuthPanel() {
  return (
    <aside
      aria-hidden="true"
      className="hidden flex-col bg-gradient-to-br from-blue-600 via-blue-700 to-blue-950 p-8 text-white lg:flex xl:p-10"
    >
      <div className="flex items-center justify-between border-b border-white/25 pb-4 text-sm">
        <span>New arrivals</span>
        <span>ShopFlow</span>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-10 px-4 xl:px-10">
        <h2 className="max-w-sm text-3xl leading-tight font-semibold text-balance">
          Everything electronic, in one place.
        </h2>
        <AuthIllustration className="mx-auto w-full max-w-sm" />
        <p className="ml-auto max-w-[14rem] text-sm text-blue-100">
          Phones, watches, audio and laptops, all in one cart.
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-white/25 pt-4 text-sm">
        <span>© 2026</span>
        <span>Electronics store</span>
      </div>
    </aside>
  );
}
