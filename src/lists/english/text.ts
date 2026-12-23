// The words on the English Log page.

import { plural } from '../../shared/format'
import { entryProgress, splitKey, type Entry, type LogProgress } from './model'

const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0)

/** "season 1, episode 4", "lesson 7", or "" for a movie */
export function partName(entry: Entry, k: string): string {
  const [s, e] = splitKey(k)
  if (entry.kind === 'movie') return ''
  if (entry.kind === 'lessons') return `lesson ${e}`
  return entry.seasons.length > 1 ? `season ${s}, episode ${e}` : `episode ${e}`
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Under the name in Next up: "Season 1, episode 4. On Netflix." */
export function nextLine(entry: Entry, k: string): string {
  const part = partName(entry, k)
  const where = whereText(entry)
  return [part && `${capital(part)}.`, where].filter(Boolean).join(' ')
}

/** "On Netflix.", "In the RealLife app.", or "" */
export function whereText(entry: Entry): string {
  if (entry.kind === 'lessons') return 'In the RealLife app.'
  return entry.where ? `On ${entry.where}.` : ''
}

/** "Series, 10 seasons, 236 episodes. On Netflix." / "RealLife lessons, 12 lessons. In the RealLife app." */
export function metaLine(entry: Entry): string {
  let what: string
  if (entry.kind === 'movie') what = 'Movie.'
  else if (entry.kind === 'lessons') what = `RealLife lessons, ${plural(entry.seasons[0], 'lesson')}.`
  else if (entry.seasons.length === 1) what = `Series, ${plural(entry.seasons[0], 'episode')}.`
  else what = `Series, ${plural(entry.seasons.length, 'season')}, ${plural(sum(entry.seasons), 'episode')}.`
  return [what, whereText(entry)].filter(Boolean).join(' ')
}

/** "3 of 236 watched", or "" for a movie (its one tick box says it) */
export function countText(entry: Entry): string {
  if (entry.kind === 'movie') return ''
  const p = entryProgress(entry)
  return `${p.done} of ${p.total} watched`
}

/** The tick box's name for screen readers: "Friends, season 1, episode 4, watched" */
export function tickLabel(entry: Entry, k: string): string {
  return [entry.name, partName(entry, k), 'watched'].filter(Boolean).join(', ')
}

/** "Season 1", "Lessons", or "Episodes" for a series with one season */
export function rowName(entry: Entry, season: number): string {
  if (entry.kind === 'lessons') return 'Lessons'
  return entry.seasons.length > 1 ? `Season ${season}` : 'Episodes'
}

/** The button that opens the other seasons: "Show seasons 2 to 10", "Show season 2", "Show the other 9 seasons" */
export function otherSeasonsText(count: number, open: number): string {
  const others = count - 1
  if (others === 1) return `Show season ${open === 1 ? 2 : 1}`
  if (open === 1) return `Show seasons 2 to ${count}`
  if (open === count) return `Show seasons 1 to ${count - 1}`
  return `Show the other ${others} seasons`
}

/** "10 of 249 watched." */
export const doneText = (p: LogProgress) => `${p.done} of ${p.total} watched.`

/** " You're watching 2 things and finished 1." */
export function groupsText(p: LogProgress): string {
  if (!p.finished) return `You're watching ${plural(p.watching, 'thing')}.`
  if (!p.watching)
    return p.finished === 1
      ? 'You finished it.'
      : p.finished === 2
        ? 'You finished both.'
        : `You finished all ${p.finished}.`
  return `You're watching ${plural(p.watching, 'thing')} and finished ${p.finished}.`
}

/** For the home page card: "Friends, season 1, episode 4" or "Forrest Gump" */
export function summaryNext(p: LogProgress): string | null {
  if (!p.next) return null
  return [p.next.entry.name, partName(p.next.entry, p.next.key)].filter(Boolean).join(', ')
}
