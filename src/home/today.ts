// What the dashboard needs to know about days: when I last did something on each list, and which poster stands open.

import type { ListId } from '../lists/registry'
import { LISTS, type StreakList } from '../streak/model'

/** The days I did something on each list: ticks from the streak's marks, workouts from their own dates. */
export function daysOf(marks: readonly string[], trained: readonly string[], today: string) {
  const days = new Map<ListId, Set<string>>()
  for (const mark of [...marks, ...trained.map((day) => `${day} khol`)]) {
    const [day, list] = mark.split(' ')
    // a newer version of the page may know a list that this one doesn't
    if (day > today || !Object.hasOwn(LISTS, list)) continue
    const { page } = LISTS[list as StreakList]
    days.set(page, (days.get(page) ?? new Set()).add(day))
  }
  return days
}

interface Used<Id> {
  id: Id
  days: ReadonlySet<string>
  done: number
  total: number
}

/** The list I used last. A finished one waits behind the others, and on the same day the first one wins. */
export function openList<Id>(lists: Used<Id>[]): Id {
  const going = lists.filter((l) => l.done < l.total)
  const last = (l: Used<Id>) => [...l.days].reduce((a, b) => (a > b ? a : b), '')
  return (going.length ? going : lists).reduce((best, l) => {
    const [a, b] = [last(best), last(l)]
    return b > a || (b === a && !best.done && l.done) ? l : best
  }).id
}
