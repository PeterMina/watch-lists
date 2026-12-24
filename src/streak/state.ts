// The days I ticked something, as kept in this browser and in my account: one mark for each tick,
// "2026-12-24 boot 3k9fz" (the day, the list, and a short code for what was ticked, not its name). The code
// is dropped after a week.
//
// Every tick has a mark of its own, so taking a tick back only ever takes its own mark away: never the day
// that another tick earned, also not one made on my phone that this browser hasn't heard of yet.

export const STORAGE_KEY = 'streak-v1'

export interface StreakState {
  days: string[]
}

/** As many as surely fit in the account (200,000 characters): about five years of three lists a day. */
const MOST = 6000

const isMark = (v: unknown): v is string => {
  const day = typeof v === 'string' && /^(\d{4}-\d{2}-\d{2}) [a-z]{1,12}( [a-z0-9]{1,5})?$/.exec(v)?.[1]
  if (!day) return false
  const time = Date.parse(`${day}T00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(day)
}

const tidy = (days: string[]) => [...new Set(days)].sort().slice(-MOST)

/**
 * Turns whatever is stored into good marks, oldest first. A list this page doesn't know stays: a newer
 * version of the page may have written it, and an old tab must not take it away.
 */
export function parseState(stored: unknown): StreakState {
  const { days } = (stored ?? {}) as Record<string, unknown>
  return { days: tidy(Array.isArray(days) ? days.filter(isMark) : []) }
}

/** A short code for an id, always the same one (FNV-1a) */
function codeOf(id: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193)
  return ((h >>> 0) % 36 ** 5).toString(36)
}

export const markOf = (day: string, list: string, id: string) => `${day} ${list} ${codeOf(id)}`

/** Days before this one keep one mark for each list, without the codes: nothing is taken back there any more. */
export const shorten = (days: Iterable<string>, before: string): StreakState => ({
  days: tidy([...days].map((m) => (m < before ? m.split(' ').slice(0, 2).join(' ') : m))),
})
