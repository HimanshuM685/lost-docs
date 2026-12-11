import { redirect } from 'next/navigation';
import { GoogleButton } from '@/components/auth-link';
import { getUser } from '@/lib/session';

export const metadata = { title: 'Sign in', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Login() {
  if (await getUser()) redirect('/account');
  return (
    <>
      <h1 className="page-title">Sign in</h1>
      <div className="prose" style={{ maxWidth: 560, marginTop: 16 }}>
        <p>Sign in to comment, like, save articles and submit your own. We only receive your name, email and avatar from Google.</p>
        <div className="engage" style={{ border: 0, padding: 0, margin: 0 }}><GoogleButton /></div>
      </div>
    </>
  );
}
