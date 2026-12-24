// What shows, how far you are and what's next, for a given set of ticks and tags.
// A port of the old page's update(): it read these from the page, this works them out from the data.

import { plural } from '../../shared/format'
import { arcRows, KIND_TAGS, MIN_PER_SLOT, type Case, type ConanList, type Entry, type Film, type TagId } from './model'
import { arcMeta, epTitle, filmLabel, filmWord, fmtMin, slotsOf } from './text'

export type MoviesMode = 'none' | 'story'

export interface ConanSettings {
  /** "No movies" hides every movie and extra */
  movies: MoviesMode
  tags: readonly TagId[]
}

export interface ConanState extends ConanSettings {
  /** episode numbers and extra keys, as text */
  watched: ReadonlySet<string>
}

const tagOn = (tags: readonly TagId[], x: { tags: TagId[] }) => x.tags.some((t) => tags.includes(t))
export const caseShown = (s: ConanSettings, c: Case) => tagOn(s.tags, c)
/** A row of extras shows or hides with its first item */
export const entryShown = (s: ConanSettings, e: Entry) => s.movies === 'story' && tagOn(s.tags, e.items[0])

/** A tag button looks on only while it does something: kinds look off while "No movies" is on */
export const tagPressed = (s: ConanSettings, t: TagId) =>
  s.tags.includes(t) && !(KIND_TAGS.includes(t) && s.movies === 'none')

/** One episode or extra, in list order */
export interface Stop {
  key: string
  arc: number
  /** "Episode 12" or the extra's label */
  label: string
  /** the case (and part), or the extra's title */
  title: string
  film: boolean
}

export interface ArcStat {
  hidden: boolean
  done: boolean
  current: boolean
  eps: number
  doneEps: number
  nf: number
  doneFilms: number
  meta: string
}

export interface ConanProgress {
  arcs: ArcStat[]
  next: Stop | null
  /** index of the arc with the next stop, or -1 */
  current: number
  /** nothing ticked yet among what shows */
  nothingTicked: boolean
  /** how far along the bar of arcs: 0 to 1 */
  reach: number
  shownArcs: number
  allEpsDone: boolean
  totalEps: number
  doneEps: number
  films: number
  filmsDone: number
  allFilmsMovies: boolean
  totalMin: number
  doneMin: number
  percent: number
}

export function caseStops(c: Case, arc: number): Stop[] {
  return c.eps.map((e, k) => ({ key: String(e), arc, label: `Episode ${e}`, title: epTitle(c, k), film: false }))
}

export const filmStop = (f: Film, arc: number): Stop => ({
  key: f.key,
  arc,
  label: filmLabel(f),
  title: f.title,
  film: true,
})

export function getProgress(list: ConanList, s: ConanState): ConanProgress {
  const order: Stop[] = []
  const stats: { eps: number; done: number; nf: number; doneFilms: number }[] = []
  let films = 0
  let filmsDone = 0
  let filmMins = 0
  let filmMinsDone = 0
  let allFilmsMovies = true
  const metas: string[] = []

  list.arcs.forEach((_, i) => {
    let eps = 0
    let slots = 0
    let done = 0
    let nf = 0
    let doneFilms = 0
    let fm = 0
    let arcAllMovies = true
    for (const row of arcRows(list, i)) {
      if (row.kind === 'case') {
        if (!caseShown(s, row.c)) continue
        row.c.eps.forEach((e) => {
          eps++
          slots += slotsOf(row.c, e)
          if (s.watched.has(String(e))) done++
        })
        order.push(...caseStops(row.c, i))
      } else {
        if (!entryShown(s, row.entry)) continue
        for (const f of row.entry.items) {
          nf++
          fm += f.mins || 0
          if (f.type !== 'movie') {
            arcAllMovies = false
            allFilmsMovies = false
          }
          films++
          filmMins += f.mins || 0
          if (s.watched.has(f.key)) {
            filmsDone++
            doneFilms++
            filmMinsDone += f.mins || 0
          }
          order.push(filmStop(f, i))
        }
      }
    }
    stats.push({ eps, done, nf, doneFilms })
    metas.push(arcMeta({ eps, nf, slots, fm, done, allMovies: arcAllMovies }))
  })

  // next up: the first unticked stop after the last ticked one, so a skipped movie never blocks you
  let last = -1
  order.forEach((st, k) => {
    if (s.watched.has(st.key)) last = k
  })
  const next = order[last + 1] ?? null
  const current = next ? next.arc : -1

  const arcs: ArcStat[] = stats.map((st, i) => ({
    hidden: st.eps === 0 && st.nf === 0,
    done: st.eps > 0 && st.done === st.eps,
    current: i === current,
    eps: st.eps,
    doneEps: st.done,
    nf: st.nf,
    doneFilms: st.doneFilms,
    meta: metas[i],
  }))
  const shownIdx = arcs.flatMap((a, i) => (a.hidden ? [] : [i]))
  const pos = current >= 0 ? shownIdx.indexOf(current) : shownIdx.length - 1
  const reach = shownIdx.length > 1 ? Math.max(0, pos) / (shownIdx.length - 1) : 0

  // totals count the episodes of every case that shows
  let totalEps = 0
  let doneEps = 0
  let totalSlots = 0
  let doneSlots = 0
  for (const a of list.arcs)
    for (const c of a.cases) {
      if (!caseShown(s, c)) continue
      for (const e of c.eps) {
        const sl = slotsOf(c, e)
        totalEps++
        totalSlots += sl
        if (s.watched.has(String(e))) {
          doneEps++
          doneSlots += sl
        }
      }
    }
  const totalMin = totalSlots * MIN_PER_SLOT + filmMins
  const doneMin = doneSlots * MIN_PER_SLOT + filmMinsDone
  return {
    arcs,
    next,
    current,
    nothingTicked: last < 0,
    reach,
    shownArcs: shownIdx.length,
    allEpsDone: stats.every((st) => st.done === st.eps),
    totalEps,
    doneEps,
    films,
    filmsDone,
    allFilmsMovies,
    totalMin,
    doneMin,
    percent: totalMin ? Math.round((doneMin / totalMin) * 100) : 0,
  }
}

/** "5 of 183 episodes watched, 1 of 29 movies" */
export const progressText = (p: ConanProgress) =>
  `${p.doneEps} of ${p.totalEps} episodes watched` +
  (p.films ? `, ${p.filmsDone} of ${plural(p.films, filmWord(p.allFilmsMovies))}` : '')

export function progressSub(p: ConanProgress): string {
  const left = p.totalMin - p.doneMin
  return (
    (left > 0 ? `${fmtMin(left)} left. The full list is ${fmtMin(p.totalMin)}.` : 'All done.') +
    (p.allFilmsMovies ? '' : " Most extras have no time on the wiki, so they aren't counted.")
  )
}

/** The line under the bar of arcs. Returns parts so the arc's name can be bold. */
export function whereText(list: ConanList, p: ConanProgress): { before: string; bold?: string; after?: string } {
  if (p.current < 0) {
    if (p.shownArcs === 0) return { before: 'Every tag is off, so nothing shows.' }
    if (p.allEpsDone) return { before: `All ${p.shownArcs} arcs done.` }
    return { before: 'You reached the end of the list. Some episodes above are still unticked.' }
  }
  const title = list.arcs[p.current].title
  if (p.nothingTicked) return { before: `Start with arc ${p.current + 1}: `, bold: title }
  const a = p.arcs[p.current]
  return {
    before: `You are in arc ${p.current + 1} of ${list.arcs.length}: `,
    bold: title,
    after: `. ${a.doneEps} of ${a.eps} episodes watched`,
  }
}

/** For the home page card */
export const summaryNext = (next: Stop | null) => (next ? `${next.label}: ${next.title}` : null)
