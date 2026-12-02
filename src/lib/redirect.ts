const REDIRECT_BASE = "http://salonbook.local";

/**
 * Returns a safe, same-origin relative path or null.
 * Rejects absolute URLs, protocol-relative URLs, and backslash tricks so the
 * `redirectTo` query parameter cannot be used for an open redirect.
 */
export function getSafeRedirectPath(
  value: string | string[] | undefined,
): string | null {
  const candidate = Array.isArray(value) ? value[0] : value;

  if (!candidate || !candidate.startsWith("/") || candidate.startsWith("//")) {
    return null;
  }

  try {
    const url = new URL(candidate, REDIRECT_BASE);

    if (url.origin !== REDIRECT_BASE) {
      return null;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
