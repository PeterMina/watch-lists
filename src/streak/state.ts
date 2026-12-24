// The days I ticked something, as kept in this browser and in my account: one mark for each day and list,
// "2026-12-24 boot". It never says what was ticked, only on which list.

export const STORAGE_KEY = 'streak-v1'

export interface StreakState {
  days: string[]
}

/** More than ten years of three lists a day, and it still fits in the account (200,000 characters). */
const MOST = 7500

const isMark = (v: unknown): v is string => {
  const day = typeof v === 'string' && /^(\d{4}-\d{2}-\d{2}) [a-z]{1,12}$/.exec(v)?.[1]
  if (!day) return false
  const time = Date.parse(`${day}T00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(day)
}

/**
 * Turns whatever is stored into good marks, oldest first. A list this page doesn't know stays: a newer
 * version of the page may have written it, and an old tab must not take it away.
 */
export function parseState(stored: unknown): StreakState {
  const { days } = (stored ?? {}) as Record<string, unknown>
  return { days: [...new Set(Array.isArray(days) ? days.filter(isMark) : [])].sort().slice(-MOST) }
}

export const markOf = (day: string, list: string) => `${day} ${list}`
