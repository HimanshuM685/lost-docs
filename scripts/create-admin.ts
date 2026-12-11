import { createInterface } from 'node:readline/promises';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db, users } from '../src/db/client';

const rl = createInterface({ input: process.stdin, output: process.stdout });
const email = (process.env.ADMIN_EMAIL ?? (await rl.question('Admin email: '))).trim().toLowerCase();
const password = await rl.question('Password (min 12 chars, shown as typed): ');
rl.close();
if (password.length < 12) throw new Error('Password too short');

const passwordHash = await bcrypt.hash(password, 12);
// Re-running resets password and 2FA (recovery path).
await db.insert(users).values({ email, passwordHash }).onConflictDoUpdate({
  target: users.email, set: { passwordHash, totpSecret: null, totpEnabled: false },
});
console.log('Admin ready:', email, '(2FA setup forced on first login)');
