"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { primaryButton } from "@/components/common/StateMessage";
import { readToken } from "@/lib/auth/session";
import { getSafeRedirect, withRedirect } from "@/lib/auth/redirect";
import { register, type AuthError } from "@/lib/auth/service";
import {
  NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validateRegister,
  type AuthErrors,
} from "@/lib/auth/validation";
import { AuthField } from "./AuthField";
import { useAuth } from "./AuthProvider";

/** After success, goes back to `?redirect=` (checked by getSafeRedirect), or home. */
export function RegisterForm() {
  const router = useRouter();
  const redirectTo = getSafeRedirect(useSearchParams().get("redirect") ?? undefined);
  const { status, signIn } = useAuth();
  const [errors, setErrors] = useState<AuthErrors>({});
  const [pending, setPending] = useState(false);

  // Signed in (just now, or already): go where the user was headed.
  useEffect(() => {
    if (status !== "authenticated") return;
    // No token cookie means the server turned it away (see proxy.ts): stay here and sign in again.
    if (readToken()) router.replace(redirectTo);
    else void signIn();
  }, [status, redirectTo, router, signIn]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const fields = {
      name: String(data.get("name")).trim(),
      email: String(data.get("email")).trim(),
      password: String(data.get("password")),
      confirmPassword: String(data.get("confirmPassword")),
    };

    const found = validateRegister(fields);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setPending(true);
    try {
      await register({ name: fields.name, email: fields.email, password: fields.password });
      await signIn();
    } catch (error) {
      setPending(false);
      const { field, message } = error as AuthError;
      setErrors({ [field ?? "form"]: message });
    }
  }

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight text-slate-900">Create account</h1>
      <p className="mt-2 text-sm text-slate-500">Sign up to keep your cart and favourites.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-10 space-y-5">
        <AuthField
          label="Name"
          name="name"
          autoComplete="name"
          placeholder="Your name"
          maxLength={NAME_MAX_LENGTH}
          error={errors.name}
        />
        <AuthField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          maxLength={255}
          error={errors.email}
        />
        <AuthField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
          maxLength={PASSWORD_MAX_LENGTH}
          error={errors.password}
        />
        <AuthField
          label="Confirm password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          maxLength={PASSWORD_MAX_LENGTH}
          error={errors.confirmPassword}
        />
        {errors.form && (
          <p role="alert" className="text-sm text-red-600">
            {errors.form}
          </p>
        )}
        <button type="submit" disabled={pending} className={`${primaryButton} h-12 w-full`}>
          {pending ? "Creating account…" : "Sign up"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link
          href={withRedirect("/login", redirectTo)}
          className="font-medium text-blue-700 underline underline-offset-4 hover:text-blue-800"
        >
          Login
        </Link>
      </p>
    </>
  );
}
