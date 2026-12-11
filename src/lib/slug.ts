export const slugRe = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Trim dashes after slicing: a cut at a word boundary must not leave a trailing "-".
export const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '') || 'article';
export const suffix = () => Math.random().toString(36).slice(2, 7);
