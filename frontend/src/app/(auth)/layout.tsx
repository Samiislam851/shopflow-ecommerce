import type { ReactNode } from "react";
import { AuthShell } from "@/components/auth/AuthShell";

/** Login and register have no store header or categories, just their own split layout. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <AuthShell>{children}</AuthShell>;
}
