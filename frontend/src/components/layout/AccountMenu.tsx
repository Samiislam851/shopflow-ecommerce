"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { UserIcon } from "@/components/icons";

const menuItem = "block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700";

/** The same person icon in every state, so nothing visibly changes when the session loads. */
export function AccountMenu({ iconClass }: { iconClass: string }) {
  const { status, user, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  const icon = <UserIcon className="size-6" />;
  if (status === "loading") {
    return (
      <span aria-hidden="true" className={iconClass}>
        {icon}
      </span>
    );
  }
  if (!user) {
    return (
      <Link href="/login" aria-label="Sign in" className={iconClass}>
        {icon}
      </Link>
    );
  }

  return (
    // Closes on Escape, or when focus leaves the menu.
    <div
      className="relative"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <button
        type="button"
        aria-label={`Account menu for ${user.name}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={iconClass}
      >
        {icon}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-slate-900">Hi, {user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <Link href="/account" onClick={() => setOpen(false)} className={menuItem}>
            Account
          </Link>
          <button type="button" onClick={signOut} className={menuItem}>
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
