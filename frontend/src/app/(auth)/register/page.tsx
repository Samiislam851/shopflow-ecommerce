import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Sign up" };

export default function RegisterPage() {
  // The form reads the URL (?redirect=), so it sits behind Suspense.
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
