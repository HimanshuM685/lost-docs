export const PER_PAGE = 12;

/** Clamp a raw `?page=` value. `outOfRange` is true when the user asked for a page that does not exist. */
export function pageInfo(total: number, raw: unknown, perPage = PER_PAGE) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const n = Number.parseInt(String(raw ?? '1'), 10);
  const wanted = Number.isFinite(n) && n >= 1 ? n : 1;
  const page = Math.min(wanted, pages);
  return { page, pages, offset: (page - 1) * perPage, outOfRange: wanted > pages };
}
