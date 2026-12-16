const RAW_BASE = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '');

/** Returns the configured base path (empty string when served from root). */
export function getBasePath(): string {
  return RAW_BASE;
}

/**
 * Prefix a root-relative asset/route path with `NEXT_PUBLIC_BASE_PATH`
 * for raw HTML tags (`<img>`, `<a>`, `<link>`, `fetch`), leaving external URLs untouched.
 * Note: `next/link` automatically prepends `basePath`, so pass unprefixed paths to `<Link>`.
 */
export function withBase(path: string): string {
  if (/^(https?:|mailto:|tel:|\/\/|#)/.test(path)) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${RAW_BASE}${clean}`;
}

/** Returns the normalized canonical site origin URL. */
export function getSiteUrl(): string {
  const raw = (process.env.SITE_URL || process.env.CF_PAGES_URL || 'https://example.com').trim();
  const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    return new URL(withProto).origin;
  } catch {
    throw new Error(`Invalid SITE_URL: "${raw}"`);
  }
}

/** Sanitizes a slug into a valid CSS `<custom-ident>` for `viewTransitionName`. */
export function toTransitionId(prefix: string, slug: string): string {
  return `${prefix}-${slug.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
}
