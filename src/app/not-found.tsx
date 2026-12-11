import Link from 'next/link';
import { Footer, Masthead } from '@/components/chrome';
export default function NotFound() {
  return (<><Masthead /><main className="page"><h1 className="page-title">Page not found</h1><p><Link href="/">Back to the latest articles</Link></p></main><Footer /></>);
}
