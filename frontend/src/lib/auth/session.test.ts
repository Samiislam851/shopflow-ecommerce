import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";

/** What the fake server answers, given the request's method, url and Authorization header. */
type Handler = (method: string, url: string, auth: string | null) => { status: number; data?: unknown };

/** Loads fresh modules (no refresh in flight) and routes both axios instances to `handler`. */
async function load(handler: Handler) {
  jest.resetModules();
  const session = await import("./session");
  const requests: string[] = [];

  const adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    const method = (config.method ?? "get").toUpperCase();
    const auth = (config.headers.Authorization as string | undefined) ?? null;
    requests.push(`${method} ${config.url}`);
    const { status, data = {} } = handler(method, config.url ?? "", auth);
    const response = { data, status, statusText: "", headers: {}, config };
    if (status >= 400) throw new AxiosError("failed", String(status), config, null, response);
    return response;
  };
  session.api.defaults.adapter = adapter;
  session.http.defaults.adapter = adapter;
  return { session, requests };
}

/** A token in the real format (header.payload.signature) that expires `seconds` from now. */
const b64 = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, "");
const makeToken = (id: string, seconds: number) =>
  `${b64({ alg: "HS256" })}.${b64({ id, exp: Math.floor(Date.now() / 1000) + seconds })}.sig`;

const tokenReply = (token: string) => ({ status: 200, data: { access_token: token, expires_in: 300 } });

describe("getValidToken and the api interceptors", () => {
  // jsdom has cookies and no navigator.locks, so the refresh runs without the cross-tab lock.
  beforeEach(() => {
    document.cookie = "shopflow_at=; Path=/; Max-Age=0";
  });

  it("returns a stored token that has not expired, without calling the backend", async () => {
    const { session, requests } = await load(() => ({ status: 500 }));
    const stored = makeToken("stored", 300);
    session.saveToken(stored);

    expect(await session.getValidToken()).toBe(stored);
    expect(requests).toEqual([]);
  });

  it("makes one refresh request when many callers find the token expired", async () => {
    const fresh = makeToken("new", 300);
    const { session, requests } = await load(() => tokenReply(fresh));
    session.saveToken(makeToken("old", -1));

    const results = await Promise.all(Array.from({ length: 10 }, () => session.getValidToken()));

    expect(results).toEqual(Array(10).fill(fresh));
    expect(requests).toEqual(["POST /auth/refresh"]);
    expect(session.readToken()?.accessToken).toBe(fresh);
  });

  it("rejects every waiting caller, clears the token and reports once when the refresh fails", async () => {
    const { session, requests } = await load(() => ({ status: 401 }));
    const onExpired = jest.fn();
    session.setSessionExpiredHandler(onExpired);
    session.saveToken(makeToken("old", -1));

    const results = await Promise.allSettled(Array.from({ length: 10 }, () => session.getValidToken()));

    expect(results.every((r) => r.status === "rejected")).toBe(true);
    expect(results[0].status === "rejected" && results[0].reason).toBeInstanceOf(session.SessionExpiredError);
    expect(requests).toEqual(["POST /auth/refresh"]);
    expect(session.readToken()).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it("refreshes once and retries once when the server answers 401", async () => {
    const fresh = makeToken("fresh", 300);
    const { session, requests } = await load((_method, url, auth) => {
      if (url === "/auth/refresh") return tokenReply(fresh);
      return auth === `Bearer ${fresh}` ? { status: 200, data: { ok: true } } : { status: 401 };
    });
    session.saveToken(makeToken("rejected", 300));

    const res = await session.api.get("/auth/me");

    expect(res.status).toBe(200);
    expect(requests).toEqual(["GET /auth/me", "POST /auth/refresh", "GET /auth/me"]);
  });
});
