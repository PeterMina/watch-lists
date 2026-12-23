// How two copies of a list become one. "Base" is the copy both sides last agreed on;
// with no base (the first sign-in on a device) nothing was agreed yet.

/** Lists of ids (ticks, tags, switches) are sets: their order doesn't matter. */
export const canonical = (v: unknown) =>
  JSON.stringify(v, (_k, val: unknown) =>
    Array.isArray(val) && val.every((x) => typeof x === 'string') ? [...val].sort() : val,
  )

const same = (a: unknown, b: unknown) => canonical(a) === canonical(b)

/**
 * Ticks: one added on either side stays, one removed on either side goes. With no base, every
 * tick from both sides stays. Order: this side's ids, then the ones only the other side has.
 */
export function mergeIds(base: readonly string[] | undefined, here: readonly string[], there: readonly string[]) {
  const b = new Set(base ?? [])
  const h = new Set(here)
  const t = new Set(there)
  const keep = (id: string) => (h.has(id) && t.has(id)) || (!b.has(id) && (h.has(id) || t.has(id)))
  return [...new Set([...here, ...there])].filter(keep)
}

/** A setting: the side that changed it wins; if both did, this device. The first time, the account's. */
export function mergeSetting<T>(base: { value: T } | undefined, here: T, there: T): T {
  if (!base) return there
  if (same(here, base.value)) return there
  return here
}

/** Each field of a stored list: `ids` fields merge as ticks, the rest as settings. */
export function mergeFields<T extends object>(
  base: T | undefined,
  here: T,
  there: T,
  ids: readonly (keyof T)[],
  merge: Partial<{ [K in keyof T]: (b: T[K] | undefined, h: T[K], t: T[K]) => T[K] }> = {},
): T {
  const out = { ...there, ...here }
  for (const k of Object.keys(out) as (keyof T)[]) {
    const own = merge[k]
    if (own) out[k] = own(base?.[k], here[k], there[k])
    else if (ids.includes(k)) {
      out[k] = mergeIds(base?.[k] as string[] | undefined, here[k] as string[], there[k] as string[]) as T[keyof T]
    } else out[k] = mergeSetting(base && { value: base[k] }, here[k], there[k])
  }
  return out
}

/** Conan keeps ticks as { "12": true }: the same rule as a list of ids. */
export const mergeTickMap = (
  base: Record<string, unknown> | undefined,
  here: Record<string, unknown>,
  there: Record<string, unknown>,
) =>
  Object.fromEntries(
    mergeIds(base && Object.keys(base), Object.keys(here), Object.keys(there)).map((k) => [k, true as const]),
  )
