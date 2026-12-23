// What to upload and what to download when a device signs in, or comes back later.
// The rule that matters most: an empty device never overwrites the account.

import { LIST_KEYS, SYNCED, type ListKey } from './lists'

/** Each list's stored value (as JSON gives it back), or nothing. */
export type Snapshot = Partial<Record<ListKey, unknown>>

/** Lists of ids (ticks, tags, switches) are sets: their order doesn't matter. Entries keep theirs. */
const canonical = (v: unknown) =>
  JSON.stringify(v, (_k, val: unknown) =>
    Array.isArray(val) && val.every((x) => typeof x === 'string') ? [...val].sort() : val,
  )

export const sameList = (key: ListKey, a: unknown, b: unknown) =>
  canonical(SYNCED[key].normalize(a)) === canonical(SYNCED[key].normalize(b))

/** First sign-in here: the side with ticks wins; if both have different ticks, Peter chooses. */
export function firstSync(local: Snapshot, cloud: Snapshot) {
  const plan = { upload: [] as ListKey[], download: [] as ListKey[], conflicts: [] as ListKey[] }
  for (const key of LIST_KEYS) {
    const here = SYNCED[key].count(local[key])
    const there = SYNCED[key].count(cloud[key])
    if (!here && !there) continue
    if (!here) plan.download.push(key)
    else if (!there) plan.upload.push(key)
    else if (!sameList(key, local[key], cloud[key])) plan.conflicts.push(key)
  }
  return plan
}

/**
 * A device that synced before: what changed here and wasn't sent yet (dirty) goes up;
 * anything else that differs comes down. A list the account doesn't have at all goes up.
 */
export function resumeSync(local: Snapshot, cloud: Snapshot, dirty: readonly ListKey[]) {
  const plan = { upload: [] as ListKey[], download: [] as ListKey[] }
  for (const key of LIST_KEYS) {
    if (dirty.includes(key)) plan.upload.push(key)
    else if (cloud[key] === undefined) {
      if (SYNCED[key].count(local[key])) plan.upload.push(key)
    } else if (!sameList(key, local[key], cloud[key])) plan.download.push(key)
  }
  return plan
}
