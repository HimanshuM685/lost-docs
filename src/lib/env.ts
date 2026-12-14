/** Reads a required env var and fails with a readable message instead of a cryptic downstream error. */
export function need(name: string, minLen = 1, env: Record<string, string | undefined> = process.env): string {
  const v = env[name]?.trim();
  if (!v) throw new Error(`Missing env var ${name}. Copy .env.example to .env.local and fill it in.`);
  if (v.length < minLen) throw new Error(`Env var ${name} must be at least ${minLen} characters.`);
  return v;
}
