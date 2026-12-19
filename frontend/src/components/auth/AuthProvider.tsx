"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { fetchMe, logout, type User } from "@/lib/auth/service";
import { clearWishlist, loadWishlistSummary } from "@/hooks/use-wishlist";
import { onAuthChange, readToken, setSessionExpiredHandler } from "@/lib/auth/session";

type Status = "loading" | "authenticated" | "unauthenticated";

interface AuthState {
  status: Status;
  user: User | null;
}

interface AuthValue extends AuthState {
  role: string | null;
  /** Call after a successful login or register: loads the user from the server. */
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const LOADING: AuthState = { status: "loading", user: null };
const SIGNED_OUT: AuthState = { status: "unauthenticated", user: null };

const AuthContext = createContext<AuthValue | null>(null);

const noSubscription = () => () => {};

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  // false while this component hydrates, so it first renders "loading" like the server HTML did.
  // Without it, a user that arrives before a late-hydrating part of the page causes a mismatch.
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  return hydrated ? value : { ...value, ...LOADING, role: null };
}

/** The state for whoever the stored token belongs to (signed out if there is none, or it fails). */
async function readState(): Promise<AuthState> {
  const user = await (readToken() ? fetchMe().catch(() => null) : null);
  return user ? { status: "authenticated", user } : SIGNED_OUT;
}

/**
 * Who is signed in: the user, their role and the status. The token itself lives in a cookie
 * (lib/auth/session); on load this asks the server who it belongs to.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<AuthState>(LOADING);
  const statusRef = useRef(state.status);
  useEffect(() => {
    statusRef.current = state.status;
  }, [state.status]);

  const signIn = useCallback(async () => setState(await readState()), []);

  const signOut = useCallback(async () => {
    await logout();
    setState(SIGNED_OUT);
    router.replace("/");
  }, [router]);

  // On load, and when another tab signs in or out.
  useEffect(() => {
    void readState().then(setState);

    return onAuthChange(() => {
      if (!readToken()) setState(SIGNED_OUT);
      else if (statusRef.current !== "authenticated") void signIn();
    });
  }, [signIn]);

  useEffect(() => {
    if (state.status === "authenticated") void loadWishlistSummary();
    else if (state.status === "unauthenticated") clearWishlist();
  }, [state.status]);

  // The refresh failed for good. Only someone who was signed in is sent to the login page.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      const wasSignedIn = statusRef.current === "authenticated";
      setState(SIGNED_OUT);
      if (wasSignedIn) {
        const here = encodeURIComponent(location.pathname + location.search);
        router.replace(`/login?redirect=${here}&expired=1`);
      }
    });
    return () => setSessionExpiredHandler(null);
  }, [router]);

  const value = useMemo(
    () => ({ ...state, role: state.user?.role ?? null, signIn, signOut }),
    [state, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
