import type { ReactNode } from "react";
import { AlertIcon, BoxIcon } from "@/components/icons";

interface StateMessageProps {
  variant: "empty" | "error";
  title: string;
  description?: string;
  children?: ReactNode; // actions
}

/** Shared layout for empty and error states (listing, wishlist, cart...). */
export function StateMessage({ variant, title, description, children }: StateMessageProps) {
  const Icon = variant === "error" ? AlertIcon : BoxIcon;
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className="flex flex-col items-center rounded-3xl bg-slate-50 px-6 py-16 text-center"
    >
      <span
        className={`mb-4 flex size-14 items-center justify-center rounded-full ${
          variant === "error" ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
        }`}
      >
        <Icon className="size-7" />
      </span>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

export const primaryButton =
  "inline-flex h-10 items-center justify-center rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300";

export const secondaryButton =
  "inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50";
