const HOME = "/";

/**
 * Where to go after logging in or registering, from the `?redirect=` query.
 * Only same-site paths are allowed, so the page can't be used to send people to another site:
 * "/cart" is fine, "//evil.com", "/\evil.com" and "https://evil.com" are not.
 * It also never sends people back to the login or register page (that would be a loop).
 */
export function getSafeRedirect(value: string | string[] | undefined): string {
  const target = Array.isArray(value) ? value[0] : value;
  if (!target || !target.startsWith("/") || target.startsWith("//")) return HOME;
  if (target.includes("\\") || /[\u0000-\u001f]/.test(target)) return HOME;
  if (/^\/(login|register)(?:[/?#]|$)/.test(target)) return HOME;
  return target;
}

/** Link to another auth page, keeping the redirect so it survives login <-> register. */
export function withRedirect(path: string, redirectTo: string): string {
  return redirectTo === HOME ? path : `${path}?redirect=${encodeURIComponent(redirectTo)}`;
}
