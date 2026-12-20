export const PER_PAGE = 12;

/** Page 1 lives at the plain topic URL, so every page can be cached by path. */
export const topicHref = (slug: string, page = 1) => (page > 1 ? `/topics/${slug}/page/${page}` : `/topics/${slug}`);

/** New path for an old `/topics/x?page=N` link, or null when the URL is not one. */
export function oldTopicPage(pathname: string, page: string | null): string | null {
  const m = /^\/topics\/([a-z0-9-]+)$/.exec(pathname);
  if (!m || page === null) return null;
  return topicHref(m[1], /^[1-9]\d{0,3}$/.test(page) ? Number(page) : 1);
}

/** Clamp a raw `?page=` value. `outOfRange` is true when the user asked for a page that does not exist. */
export function pageInfo(total: number, raw: unknown, perPage = PER_PAGE) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const n = Number.parseInt(String(raw ?? '1'), 10);
  const wanted = Number.isFinite(n) && n >= 1 ? n : 1;
  const page = Math.min(wanted, pages);
  return { page, pages, offset: (page - 1) * perPage, outOfRange: wanted > pages };
}
