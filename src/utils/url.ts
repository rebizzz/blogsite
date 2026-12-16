/**
 * Prefix a root-relative path with Astro's configured `base` (`BASE_URL`),
 * leaving external URLs, mailto links, and hash fragments untouched.
 */
export function withBase(path: string): string {
  if (/^(https?:|mailto:|tel:|\/\/|#)/.test(path)) return path;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}` || '/';
}

/**
 * Strip `BASE_URL` and trailing slashes to compare a route against nav hrefs.
 */
export function normalizeRoute(pathname: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const stripped = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  return stripped.replace(/\/+$/, '') || '/';
}
