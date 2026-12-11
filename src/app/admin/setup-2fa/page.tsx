import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { db, users } from '@/db/client';
import { requireAdmin } from '@/lib/auth';
import { decrypt, encrypt } from '@/lib/crypto';
import { newSecret, totpUri } from '@/lib/totp';
import { SetupForm } from './form';

export default async function Setup() {
  let user = await requireAdmin({ allowNo2fa: true });
  if (user.totpEnabled) redirect('/admin');
  let secret = user.totpSecret ? decrypt(user.totpSecret) : null;
  if (!secret) {
    secret = newSecret();
    await db.update(users).set({ totpSecret: encrypt(secret) }).where(eq(users.id, user.id));
  }
  const qr = await QRCode.toDataURL(totpUri(secret, user.email));
  return (
    <>
      <h1>Set up two-factor login</h1>
      <p>Scan with an authenticator app, then enter the 6-digit code.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt="2FA QR code" width={200} height={200} />
      <p>Or enter manually: <code>{secret}</code></p>
      <SetupForm />
    </>
  );
}
