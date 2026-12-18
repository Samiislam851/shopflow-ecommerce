import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeftIcon } from "@/components/icons";
import { Logo } from "@/components/layout/Logo";
import { AuthPanel } from "./AuthPanel";

/** Split layout shared by the login and register pages: the form on the left, artwork on the right. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-2">
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <header className="relative flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-1 rounded-lg text-sm text-slate-500 hover:text-slate-900"
          >
            <ChevronLeftIcon className="size-4" />
            Back
          </Link>
          <div className="absolute left-1/2 -translate-x-1/2">
            <Logo />
          </div>
        </header>
        <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          {children}
        </main>
      </div>
      <AuthPanel />
    </div>
  );
}
