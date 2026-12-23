// English Log: a list you fill yourself. Each entry is a movie, a series or a set of RealLife lessons,
// and every episode (or lesson) in it can be ticked. No React here, so it can be tested on its own.

import { plural } from '../../shared/format'

export type Kind = 'movie' | 'series' | 'lessons'

export interface Entry {
  id: string
  kind: Kind
  name: string
  /** Episodes in each season. A movie is [1], and a set of lessons is [number of lessons]. */
  seasons: number[]
  /** Where you watch it, like "Netflix". Empty if you didn't say. Lessons are always in the RealLife app. */
  where: string
  /** Ticked episodes as "season-episode", counted from 1: "1-4" is season 1, episode 4. */
  watched: string[]
  /** When you last ticked something here (ms), so Next up follows what you watched last. 0 if never. */
  ticked: number
  /** Which colored page it's printed on. Kept, so colors don't move when you remove something. */
  color: number
}

export interface LogState {
  entries: Entry[]
}

export const COLORS = 8
export const MAX_NAME = 80
export const MAX_WHERE = 40
export const MAX_SEASONS = 60
export const MAX_EPISODES = 2000

export const key = (season: number, episode: number) => `${season}-${episode}`
export const splitKey = (k: string): [number, number] => {
  const [s, e] = k.split('-').map(Number)
  return [s, e]
}

/** Every episode of an entry, in order: season 1 first. */
export function itemsOf(entry: Pick<Entry, 'seasons'>): string[] {
  return entry.seasons.flatMap((n, s) => Array.from({ length: n }, (_, e) => key(s + 1, e + 1)))
}

export interface EntryProgress {
  total: number
  done: number
  /** The first unticked episode after the last ticked one, so a skipped episode never blocks you. */
  next: string | null
  finished: boolean
  /** The season to show open: the one Next up is in, or the last one you ticked in. */
  season: number
}

export function entryProgress(entry: Entry): EntryProgress {
  const items = itemsOf(entry)
  const watched = new Set(entry.watched)
  let last = -1
  items.forEach((k, i) => {
    if (watched.has(k)) last = i
  })
  const next = items.slice(last + 1).find((k) => !watched.has(k)) ?? null
  const done = items.filter((k) => watched.has(k)).length
  const at = next ?? (last >= 0 ? items[last] : items[0])
  return { total: items.length, done, next, finished: done === items.length, season: splitKey(at)[0] }
}

export interface LogProgress {
  total: number
  done: number
  /** What to watch now: the next episode of what you ticked last, or of the first thing you haven't finished. */
  next: { entry: Entry; key: string } | null
  watching: number
  finished: number
}

export function logProgress(state: LogState): LogProgress {
  const rows = state.entries.map((entry) => ({ entry, p: entryProgress(entry) }))
  const withNext = rows.filter((r) => r.p.next)
  const recent = [...withNext].filter((r) => r.entry.ticked > 0).sort((a, b) => b.entry.ticked - a.entry.ticked)[0]
  const pick = recent ?? withNext[0]
  return {
    total: rows.reduce((n, r) => n + r.p.total, 0),
    done: rows.reduce((n, r) => n + r.p.done, 0),
    next: pick ? { entry: pick.entry, key: pick.p.next! } : null,
    watching: rows.filter((r) => !r.p.finished).length,
    finished: rows.filter((r) => r.p.finished).length,
  }
}

/** Ticks or unticks one episode. Ticking also marks this entry as the one you watched last. */
export function setTick(state: LogState, id: string, k: string, on: boolean, now: number): LogState {
  return {
    entries: state.entries.map((e) => {
      if (e.id !== id) return e
      const rest = e.watched.filter((w) => w !== k)
      return on ? { ...e, watched: [...rest, k], ticked: now } : { ...e, watched: rest }
    }),
  }
}

/** Every episode up to and including `upTo`, for "I've already watched some". */
export function upToKeys(entry: Pick<Entry, 'seasons'>, upTo: string): string[] {
  const items = itemsOf(entry)
  const i = items.indexOf(upTo)
  return i < 0 ? [] : items.slice(0, i + 1)
}

/* ---------- the Add and Change box ---------- */

export interface EntryForm {
  kind: Kind
  name: string
  /** Series: "24, 24, 25". Lessons: "12". Ignored for a movie. */
  counts: string
  where: string
  /** Already watched up to here: season and episode (series), lesson (lessons, in `upToEpisode`), or a movie. */
  upToSeason: string
  upToEpisode: string
  watchedMovie: boolean
}

export const emptyForm: EntryForm = {
  kind: 'series',
  name: '',
  counts: '',
  where: '',
  upToSeason: '',
  upToEpisode: '',
  watchedMovie: false,
}

export type FormField = 'name' | 'counts' | 'upTo'
export type FormResult =
  | { ok: true; seasons: number[]; name: string; where: string; upTo: string | null }
  | { ok: false; field: FormField; message: string }

const whole = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : NaN)

/** Checks what was typed in the box. Says what to fix, one thing at a time. */
export function readForm(f: EntryForm): FormResult {
  const name = f.name.trim().replace(/\s+/g, ' ')
  if (!name) return { ok: false, field: 'name', message: 'Type a name.' }
  if (name.length > MAX_NAME)
    return { ok: false, field: 'name', message: `Make the name ${MAX_NAME} letters or fewer.` }
  const where = f.kind === 'lessons' ? '' : f.where.trim().replace(/\s+/g, ' ').slice(0, MAX_WHERE)

  let seasons: number[]
  if (f.kind === 'movie') {
    seasons = [1]
  } else if (f.kind === 'lessons') {
    const n = whole(f.counts)
    if (!(n >= 1 && n <= MAX_EPISODES))
      return { ok: false, field: 'counts', message: `Type how many lessons there are, from 1 to ${MAX_EPISODES}.` }
    seasons = [n]
  } else {
    const parts = f.counts.split(/[\s,]+/).filter(Boolean)
    seasons = parts.map(whole)
    if (!parts.length || seasons.some((n) => !(n >= 1 && n <= MAX_EPISODES)))
      return {
        ok: false,
        field: 'counts',
        message: 'Type how many episodes each season has, with commas between them, like 24, 24, 25.',
      }
    if (seasons.length > MAX_SEASONS)
      return { ok: false, field: 'counts', message: `That's more than ${MAX_SEASONS} seasons. Check the numbers.` }
  }

  let upTo: string | null = null
  if (f.kind === 'movie') {
    upTo = f.watchedMovie ? key(1, 1) : null
  } else if (f.kind === 'lessons') {
    if (f.upToEpisode.trim()) {
      const e = whole(f.upToEpisode)
      if (!(e >= 1 && e <= seasons[0]))
        return {
          ok: false,
          field: 'upTo',
          message: `There are ${seasons[0]} lessons. Type a lesson from 1 to ${seasons[0]}.`,
        }
      upTo = key(1, e)
    }
  } else if (f.upToSeason.trim() || f.upToEpisode.trim()) {
    const s = whole(f.upToSeason)
    if (!(s >= 1 && s <= seasons.length))
      return {
        ok: false,
        field: 'upTo',
        message: `It has ${plural(seasons.length, 'season')}. Type a season from 1 to ${seasons.length}.`,
      }
    const e = whole(f.upToEpisode)
    if (!(e >= 1 && e <= seasons[s - 1]))
      return {
        ok: false,
        field: 'upTo',
        message: `Season ${s} has ${plural(seasons[s - 1], 'episode')}. Type an episode from 1 to ${seasons[s - 1]}.`,
      }
    upTo = key(s, e)
  }
  return { ok: true, seasons, name, where, upTo }
}

/** A new entry from a checked form. It goes on the next colored page. */
export function newEntry(
  kind: Kind,
  r: Extract<FormResult, { ok: true }>,
  state: LogState,
  id: string,
  now: number,
): Entry {
  const last = state.entries[state.entries.length - 1]
  const watched = r.upTo ? upToKeys({ seasons: r.seasons }, r.upTo) : []
  return {
    id,
    kind,
    name: r.name,
    seasons: r.seasons,
    where: r.where,
    watched,
    ticked: watched.length ? now : 0,
    color: last ? (last.color + 1) % COLORS : 0,
  }
}

/** Changes the name, the episodes or the place. Ticks on episodes that are still there stay ticked. */
export function changeEntry(entry: Entry, r: Extract<FormResult, { ok: true }>): Entry {
  const still = new Set(itemsOf({ seasons: r.seasons }))
  return {
    ...entry,
    name: r.name,
    seasons: r.seasons,
    where: r.where,
    watched: entry.watched.filter((k) => still.has(k)),
  }
}

/** The form filled in with an entry, for Change. */
export function formOf(entry: Entry): EntryForm {
  return {
    ...emptyForm,
    kind: entry.kind,
    name: entry.name,
    counts: entry.kind === 'movie' ? '' : entry.seasons.join(', '),
    where: entry.where,
  }
}

export function makeId(now = Date.now(), random = Math.random()): string {
  return `e${now.toString(36)}${Math.floor(random * 36 ** 4)
    .toString(36)
    .padStart(4, '0')}`
}
