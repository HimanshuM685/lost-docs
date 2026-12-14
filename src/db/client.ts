import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { need } from '@/lib/env';
import * as schema from './schema';

const makeDb = () => drizzle(neon(need('DATABASE_URL')), { schema });
type Db = ReturnType<typeof makeDb>;

// Lazy: importing this module never throws; a missing DATABASE_URL fails with a clear message on first use.
let inst: Db | undefined;
const real = () => (inst ??= makeDb());
export const db = new Proxy({} as Db, {
  get: (_, k) => Reflect.get(real(), k),
  has: (_, k) => Reflect.has(real(), k),
  ownKeys: () => Reflect.ownKeys(real()),
  getOwnPropertyDescriptor: (_, k) => { const d = Reflect.getOwnPropertyDescriptor(real(), k); return d && { ...d, configurable: true }; },
  getPrototypeOf: () => Reflect.getPrototypeOf(real()),
});
export * from './schema';
