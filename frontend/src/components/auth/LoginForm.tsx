"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { primaryButton } from "@/components/common/StateMessage";
import { readToken } from "@/lib/auth/session";
import { getSafeRedirect, withRedirect } from "@/lib/auth/redirect";
import { login, type AuthError } from "@/lib/auth/service";
import { PASSWORD_MAX_LENGTH, validateLogin, type AuthErrors } from "@/lib/auth/validation";
import { AuthField } from "./AuthField";
import { useAuth } from "./AuthProvider";

/** After success, goes back to `?redirect=` (checked by getSafeRedirect), or home. */
export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirectTo = getSafeRedirect(params.get("redirect") ?? undefined);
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
    const credentials = {
      email: String(data.get("email")).trim(),
      password: String(data.get("password")),
    };

    const found = validateLogin(credentials);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setPending(true);
    try {
      await login(credentials);
      await signIn();
    } catch (error) {
      setPending(false);
      setErrors({ form: (error as AuthError).message });
    }
  }

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight text-slate-900">Login</h1>
      <p className="mt-2 text-sm text-slate-500">Welcome back. Sign in to continue shopping.</p>
      {params.get("expired") && (
        <p role="status" className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Your session expired. Please sign in again.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-10 space-y-5">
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
          autoComplete="current-password"
          placeholder="Your password"
          maxLength={PASSWORD_MAX_LENGTH}
          error={errors.password}
        />
        {errors.form && (
          <p role="alert" className="text-sm text-red-600">
            {errors.form}
          </p>
        )}
        <button type="submit" disabled={pending} className={`${primaryButton} h-12 w-full`}>
          {pending ? "Logging in…" : "Login"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        Don&apos;t have an account?{" "}
        <Link
          href={withRedirect("/register", redirectTo)}
          className="font-medium text-blue-700 underline underline-offset-4 hover:text-blue-800"
        >
          Sign up
        </Link>
      </p>
    </>
  );
}
