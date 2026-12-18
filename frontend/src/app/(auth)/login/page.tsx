import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  // The form reads the URL (?redirect=), so it sits behind Suspense.
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
