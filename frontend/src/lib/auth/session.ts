import axios, { type AxiosError } from "axios";

/**
 * The access token lives in a cookie, not localStorage, so the server (proxy.ts) receives it with
 * every page request and can keep visitors out of pages before they render. The browser reads
 * and writes it itself; it is not HttpOnly, so a script on the page could read it.
 */
const COOKIE = "shopflow_at";
/** As long as the refresh token lives, so the browser can renew an access token that expired. */
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

/** A token this close to expiring counts as expired. */
const MARGIN_MS = 10_000;

interface StoredToken {
  accessToken: string;
  /** When it stops working (milliseconds since 1970), read from the token's `exp` claim. */
  expiresAt: number;
}

// Cookies have no change event, so tabs tell each other about a sign-in or sign-out themselves.
const channel = typeof window !== "undefined" && "BroadcastChannel" in window ? new BroadcastChannel("shopflow-auth") : null;

/** Calls `handler` when another tab signs in, signs out or renews the token. Returns an unsubscribe. */
export function onAuthChange(handler: () => void): () => void {
  channel?.addEventListener("message", handler);
  return () => channel?.removeEventListener("message", handler);
}

export function readToken(): StoredToken | null {
  const entry = document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE}=`));
  if (!entry) return null;
  const accessToken = entry.slice(COOKIE.length + 1);
  try {
    const payload = accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return { accessToken, expiresAt: JSON.parse(atob(payload)).exp * 1000 };
  } catch {
    return null; // not a token we can read: behave as signed out
  }
}

function writeCookie(value: string, maxAge: number) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
  channel?.postMessage("changed");
}

export const saveToken = (accessToken: string) => writeCookie(accessToken, COOKIE_MAX_AGE);
export const clearToken = () => writeCookie("", 0);

const isFresh = (token: StoredToken) => token.expiresAt - Date.now() > MARGIN_MS;

export class SessionExpiredError extends Error {
  constructor() {
    super("Your session expired. Please sign in again.");
  }
}

// The provider registers this to hear about an expired session (plain code can't use context).
let onExpired: (() => void) | null = null;
export function setSessionExpiredHandler(handler: (() => void) | null) {
  onExpired = handler;
}

/** For calls that don't need a token (login, register, refresh, logout). */
export const http = axios.create({ baseURL: "/api/v1", timeout: 15_000 });

/** For calls that need a signed-in user: the interceptors below add the token and handle a 401. */
export const api = axios.create({ baseURL: "/api/v1", timeout: 15_000 });

/** POST /auth/refresh. The refresh token is an HttpOnly cookie, so the browser sends it itself. */
async function requestNewToken(rejected?: string): Promise<string> {
  // Another tab may have refreshed while we waited for the lock: use its token.
  const stored = readToken();
  if (stored && isFresh(stored) && stored.accessToken !== rejected) return stored.accessToken;

  try {
    const { data } = await http.post("/auth/refresh");
    saveToken(data.access_token);
    return data.access_token;
  } catch {
    throw new SessionExpiredError();
  }
}

// A refresh token works once, so two refreshes at the same time would sign the user out.
// In one tab everyone shares a single promise; across tabs a lock lets one refresh at a time.
let refreshing: Promise<string> | null = null;

function refresh(rejected?: string): Promise<string> {
  refreshing ??= (async () => {
    try {
      const run = () => requestNewToken(rejected);
      return await (navigator.locks ? navigator.locks.request("shopflow-refresh", run) : run());
    } catch (error) {
      clearToken();
      onExpired?.();
      throw error;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/**
 * A token that works now: the stored one if it hasn't expired, otherwise a new one (everyone who
 * asks meanwhile waits for the same refresh). Pass a token the server just rejected to force one.
 */
export function getValidToken(rejected?: string): Promise<string> {
  const stored = readToken();
  if (!rejected && stored && isFresh(stored)) return Promise.resolve(stored.accessToken);
  return refresh(rejected);
}

declare module "axios" {
  interface AxiosRequestConfig {
    _retried?: boolean;
  }
}

// Every request waits for a valid token (a refresh, if the stored one has expired).
api.interceptors.request.use(async (config) => {
  config.headers.Authorization = `Bearer ${await getValidToken()}`;
  return config;
});

// A 401 means the server rejected the token: refresh once (shared with everyone else) and retry once.
api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config;
  if (error.response?.status !== 401 || !config || config._retried) throw error;
  config._retried = true;
  await getValidToken(String(config.headers.Authorization).replace("Bearer ", ""));
  return api(config); // the request interceptor attaches the new token
});
