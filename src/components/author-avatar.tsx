import { initialOf } from '@/lib/profile';

/** Google photo (no referrer, as Google's image host requires) with the first letter of the name as fallback. */
export function AuthorAvatar({ name, image, size = '' }: { name: string; image: string | null; size?: '' | 'md' | 'lg' }) {
  const px = size === 'lg' ? 72 : size === 'md' ? 56 : 36;
  return (
    <span className={`avatar${size ? ` ${size}` : ''}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image ? <img src={image} alt="" width={px} height={px} referrerPolicy="no-referrer" decoding="async" /> : initialOf(name)}
    </span>
  );
}
