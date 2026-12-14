import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { need } from '@/lib/env';
import * as schema from './schema';

type Db = ReturnType<typeof makeDb>;
const makeDb = () => drizzle(neon(need('DATABASE_URL')), { schema });

// Lazy: importing this module never throws; a missing DATABASE_URL fails with a clear message on first use.
let inst: Db | undefined;
export const db = new Proxy({} as Db, {
  get: (_, k) => Reflect.get((inst ??= makeDb()), k),
});
export * from './schema';
