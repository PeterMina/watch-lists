// Where you are in the list, worked out from your ticks. Pure functions, no React.

import { formatMinutes, joinAnd, numberRange } from '../../shared/format'
import { EP_MIN } from './data/extras'
import { arcTotal, isOptional, isScreen, itemLabel, type Arc, type Item, type OnePaceList } from './model'

export interface Switches {
  showTitles: boolean
  showFiller: boolean
  showFilms: boolean
}

export interface Progress {
  /** the first unticked item on the main path, or null when everything is ticked */
  next: Item | null
  /** its place on the main path (the list length when everything is ticked) */
  nextIndex: number
  /** ticked items on the main path */
  watchedCount: number
  /** minutes watched on the main path */
  doneMin: number
  /** true when the minutes include anime episodes, whose length is a guess */
  approx: boolean
  /** optional items ticked, as words: ["1 movie", "2 filler episodes"] */
  plus: string[]
  /** numbered arcs (and One Pace extras) fully ticked */
  arcsDone: number
  arcsMain: number
}

export function getProgress(list: OnePaceList, watched: ReadonlySet<string>): Progress {
  const next = list.items.find((it) => !watched.has(it.id)) ?? null
  let doneMin = 0
  let approx = false
  for (const a of list.arcs) {
    if (isOptional(a)) continue
    const ws = a.items.filter((it) => watched.has(it.id))
    if (ws.some((it) => it.approx)) approx = true
    doneMin += ws.length === a.items.length ? arcTotal(a) : ws.reduce((s, it) => s + it.min, 0)
  }
  const countWatched = (test: (it: Item) => boolean) => list.all.filter((it) => test(it) && watched.has(it.id)).length
  const plus = (
    [
      [countWatched((it) => it.kind === 'movie'), 'movie'],
      [countWatched((it) => it.kind === 'special'), 'TV special'],
      [countWatched((it) => !!it.arc.filler), 'filler episode'],
    ] as const
  )
    .filter(([c]) => c)
    .map(([c, w]) => `${c} ${w}${c === 1 ? '' : 's'}`)
  const numbered = list.arcs.filter((a) => !a.extra)
  return {
    next,
    nextIndex: next ? next.i! : list.items.length,
    watchedCount: list.items.filter((it) => watched.has(it.id)).length,
    doneMin,
    approx,
    plus,
    arcsDone: numbered.filter((a) => a.items.every((it) => watched.has(it.id))).length,
    arcsMain: numbered.length,
  }
}

/** The progress line under the title, without its bold start: "watched, 2 h 29 min of about 267 h." */
export function progressRest(list: OnePaceList, p: Progress): string {
  return (
    ` watched, ${formatMinutes(p.doneMin, p.approx)} of about ${Math.round(list.totalMin / 60)} h.` +
    (p.plus.length ? ` Plus ${joinAnd(p.plus)}.` : '')
  )
}

/** The compass needle: -120° at the start, +120° when everything is ticked. */
export const needleAngle = (list: OnePaceList, p: Progress): number => -120 + 240 * (p.nextIndex / list.items.length)

/**
 * Titles of things you haven't reached stay hidden (no spoilers).
 * A movie card's titles show once you reach the card's place on the path.
 */
export function isTitleShown(it: Item, p: Progress, switches: Switches, watched: ReadonlySet<string>): boolean {
  if (switches.showTitles || watched.has(it.id)) return true
  if (it.arc.movies) return p.nextIndex >= it.arc.pos!
  return (it.i !== undefined && it.i <= p.nextIndex) || it.arc.extra
}

/** A filler arc's name shows once you reach its place, or tick one of its episodes. */
export function isFillerNameShown(a: Arc, p: Progress, switches: Switches, watchedInArc: number): boolean {
  return switches.showTitles || p.nextIndex >= a.pos! || watchedInArc > 0
}

export const HIDDEN_TITLE = 'Title hidden until you get here'

export interface NextUp {
  arc: string
  title: string
  meta: string
}

export function nextUpText(next: Item | null): NextUp {
  if (!next) return { arc: 'All caught up', title: "You've watched everything in the list.", meta: '' }
  const arc = isScreen(next) ? itemLabel(next) : next.arc.extra ? 'Extra' : `${next.arc.num}. ${next.arc.title}`
  const title =
    next.kind === 'ep'
      ? `Anime episode ${next.n}`
      : next.arc.extra
        ? (next.title ?? '')
        : `Part ${next.n}: ${next.title}`
  let meta: string
  if (next.kind === 'ep') meta = `About ${EP_MIN} min. Not in One Pace yet.`
  else if (isScreen(next))
    meta = `${formatMinutes(next.min)}. The normal ${next.kind === 'movie' ? 'film' : 'TV special'} from ${next.year}, not One Pace.`
  else
    meta =
      formatMinutes(next.min) +
      (next.ch && !/[A-Za-z]/.test(next.ch) ? `. Manga chapters ${numberRange(next.ch)}.` : '.')
  return { arc, title, meta }
}

/** One line for the home page card. */
export function summaryNext(next: Item | null): string | null {
  if (!next) return null
  if (next.arc.extra) return next.title ?? null
  if (next.kind === 'ep') return `${next.arc.title}, anime episode ${next.n}`
  return `${next.arc.title}, part ${next.n}: ${next.title}`
}

/** "You're in arc 2, Orange Town." and the like, after "N of 37 arcs done." */
export function hereText(here: Arc): string {
  if (here.movies) return `You're at ${here.title}.`
  return `You're in ${here.extra ? 'an extra' : `arc ${here.num}`}, ${here.title}.`
}
