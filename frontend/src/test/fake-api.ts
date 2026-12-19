import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { api, saveToken } from "@/lib/auth/session";

/** What the fake backend answers. `"offline"` is a request that never reaches a server. */
export type Reply = { status: number; data?: unknown } | "offline";

/** An access token in the real format that is valid for the next five minutes. */
function validToken(): string {
  const b64 = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, "");
  return `${b64({ alg: "HS256" })}.${b64({ exp: Math.floor(Date.now() / 1000) + 300 })}.sig`;
}

/**
 * Signs a user in (a valid token cookie) and sends every `api` request to `handler` instead of the
 * network. Returns the log of requests, as "METHOD /path", in the order they were made.
 */
export function fakeBackend(handler: (method: string, url: string) => Reply | Promise<Reply>): string[] {
  const requests: string[] = [];
  api.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    const method = (config.method ?? "get").toUpperCase();
    const url = config.url ?? "";
    requests.push(`${method} ${url}`);
    const reply = await handler(method, url); // a handler may answer later, to test what shows meanwhile
    if (reply === "offline") throw new AxiosError("Network Error", "ERR_NETWORK", config);
    const response = { data: reply.data ?? {}, status: reply.status, statusText: "", headers: {}, config };
    if (reply.status >= 400) throw new AxiosError("failed", String(reply.status), config, null, response);
    return response;
  };
  saveToken(validToken());
  return requests;
}

/** One entry of `GET /wishlist`, as the backend sends it. */
export function apiItem(id: number, name: string, extra: { added_at?: string; wishlist_count?: number } = {}) {
  return {
    product: {
      id,
      name,
      description: `${name} description`,
      category: "Phones",
      brand: "Acme",
      price: 1000 + id,
      stock: 5,
      image_url: null,
      average_rating: null,
      review_count: 0,
      created_at: "2026-12-01T00:00:00Z",
    },
    added_at: extra.added_at ?? "2026-12-19T10:00:00Z",
    wishlist_count: extra.wishlist_count ?? 1,
  };
}
