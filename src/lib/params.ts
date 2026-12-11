/** Search params arrive as string | string[] (a repeated key). Take the first value so `.trim()` and friends never see an array. */
export function flat<T extends Record<string, string | string[] | undefined>>(sp: T): { [K in keyof T]: string | undefined } {
  return Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as { [K in keyof T]: string | undefined };
}
