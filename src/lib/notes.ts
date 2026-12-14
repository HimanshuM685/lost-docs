/** Fixed messages only: the URL carries a code, never free text. */
export const NOTES: Record<string, string> = {
  'img-format': 'Saved without the image: use a PNG, JPEG or WebP file.',
  'img-big': 'Saved without the image: it is over 3.5 MB.',
  'img-paused': 'Saved without the image: image uploads are paused for now.',
  'img-limit': 'Saved without the image: you reached today’s image upload limit.',
  'slow-down': 'Too many changes in a short time. Wait a bit and try again.',
  'img-failed': 'Saved without the image: the upload failed. Try again later.',
};

/** Own-key lookup for messages keyed by a URL value: `?x=__proto__` must not resolve to Object.prototype. */
export const lookup = (map: Record<string, string>, key: string | undefined) => (key && Object.hasOwn(map, key) ? map[key] : undefined);
