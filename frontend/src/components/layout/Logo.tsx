import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      aria-label="ShopFlow home"
      className="flex items-center gap-2 rounded-lg text-xl font-extrabold tracking-tight text-blue-700"
    >
      <span
        aria-hidden="true"
        className="flex size-8 items-center justify-center rounded-lg bg-blue-600 text-base text-white"
      >
        S
      </span>
      ShopFlow
    </Link>
  );
}
