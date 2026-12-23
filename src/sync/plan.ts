// How a list on this device and the same list in the account become one, and what that means:
// what to put on this device, and what to send. Ticks from both sides are kept; a tick removed
// on either side since they last agreed stays removed. Nothing here ever reads a cache: the
// engine only calls it with what the server said.

import { canonical } from './merge'
import { SYNCED, type ListKey } from './lists'

/** Each list's stored value (as JSON gives it back), or nothing. */
export type Snapshot = Partial<Record<ListKey, unknown>>

export const sameList = (key: ListKey, a: unknown, b: unknown) =>
  canonical(SYNCED[key].normalize(a)) === canonical(SYNCED[key].normalize(b))

export interface Step {
  /** The list both sides should have now. */
  merged: unknown
  /** Put this on this device (only when it differs). */
  setLocal?: unknown
  /** Send this to the account (only when it differs). */
  send?: unknown
}

/**
 * `base`: the list both sides last agreed on (none before the first sign-in here).
 * `cloud`: the account's list, as the server has it right now (none if the account has never had it).
 */
export function reconcile(key: ListKey, base: unknown, local: unknown, cloud: unknown): Step {
  const { normalize, merge } = SYNCED[key]
  const here = normalize(local)
  if (cloud === undefined) {
    // nothing in the account to lose: send this device's list, unless it's empty
    return sameList(key, here, undefined) ? { merged: here } : { merged: here, send: here }
  }
  const there = normalize(cloud)
  const merged = normalize(merge(base === undefined ? undefined : normalize(base), here, there))
  return {
    merged,
    ...(sameList(key, merged, here) ? {} : { setLocal: merged }),
    ...(sameList(key, merged, there) ? {} : { send: merged }),
  }
}
