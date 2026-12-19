"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

/** The signed-in user's details. Visitors who aren't signed in are sent to log in first. */
export function AccountView() {
  const router = useRouter();
  const { status, user } = useAuth();
  const checked = useRef(false);

  // Only the first answer decides. Signing out later sends you home (see AuthProvider), not here.
  useEffect(() => {
    if (status === "loading" || checked.current) return;
    checked.current = true;
    if (status === "unauthenticated") router.replace("/login?redirect=%2Faccount");
  }, [status, router]);

  if (!user) return <div className="h-40 max-w-md animate-pulse rounded-2xl bg-slate-100" />;

  const rows = [
    ["Name", user.name],
    ["Email", user.email],
    ["Role", user.role],
    ["Member since", new Date(user.createdAt).toLocaleDateString("en-GB", { dateStyle: "long" })],
  ];

  return (
    <dl className="max-w-md divide-y divide-slate-100 rounded-2xl border border-slate-200 px-5">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-3 text-sm">
          <dt className="text-slate-500">{label}</dt>
          <dd className="truncate font-medium text-slate-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
