import { compactVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Keeps visitors out of protected pages before they render. It reads the access token cookie,
 * checks its signature and takes the role from it:
 *  - no valid token: sent to /login (and back here afterwards);
 *  - /admin needs the "admin" role.
 * An expired token still passes: the browser renews it with the refresh token. This only decides
 * which pages open; the API checks the token and the role itself on every request.
 */
export async function proxy(request: NextRequest) {
  const key = process.env.ACCESS_TOKEN_SECRET_KEY;
  if (!key) throw new Error("ACCESS_TOKEN_SECRET_KEY is not set (it must match the backend's)");

  const role = await roleFrom(request.cookies.get("shopflow_at")?.value, new TextEncoder().encode(key));
  const { pathname, search } = request.nextUrl;

  if (!role) {
    const login = new URL("/login", request.url);
    login.searchParams.set("redirect", pathname + search);
    return NextResponse.redirect(login);
  }
  if (pathname.startsWith("/admin") && role !== "admin") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

/** The role in a token signed with `key`, or null if there is no token or it is not genuine. */
async function roleFrom(token: string | undefined, key: Uint8Array): Promise<string | null> {
  if (!token) return null;
  try {
    // Signature only: expiry is deliberately not checked (see above).
    const { payload } = await compactVerify(token, key, { algorithms: ["HS256"] });
    return JSON.parse(new TextDecoder().decode(payload)).role ?? "user";
  } catch {
    return null;
  }
}

export const config = { matcher: ["/account/:path*", "/admin/:path*"] };
