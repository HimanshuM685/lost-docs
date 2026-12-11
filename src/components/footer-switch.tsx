'use client';
import { usePathname } from 'next/navigation';

// Which footer each route gets. Edit here to change.
const NONE = ['/account', '/write', '/login'];
const COMPACT = ['/articles', '/search'];
const at = (p: string, list: string[]) => list.some((x) => p === x || p.startsWith(`${x}/`));

export function FooterSwitch({ full, compact }: { full: React.ReactNode; compact: React.ReactNode }) {
  const p = usePathname();
  if (at(p, NONE)) return null;
  return at(p, COMPACT) ? compact : full;
}
