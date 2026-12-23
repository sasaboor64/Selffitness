const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Builds a link that still works when the site is hosted under a sub-path. */
export function url(path: `/${string}`): string {
  return base + path;
}
