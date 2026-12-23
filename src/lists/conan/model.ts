// Conan Pace: the cases, the movies and extras, and where each extra goes in the list.
// The data was read out of the old single-file page, so ids and order are the same as before.

import data from './data/conan-list-2026-12-23.json'

/** Tags, in the order of the buttons. A case or extra shows when any of its tags is on. */
export const TAG_NAMES = {
  main: 'Main story',
  small: 'Small moments',
  kid: 'Kaitou Kid',
  heiji: 'Heiji and Kazuha',
  sato: 'Sato and Takagi',
  fav: 'Fan favorites',
  bonus: 'Movie bonus episodes',
  police: 'Police Academy',
  movies: 'Movies',
  ovas: 'OVAs',
  specials: 'Specials',
  spinoffs: 'Spin-offs',
} as const

export type TagId = keyof typeof TAG_NAMES
export const TAG_ORDER = Object.keys(TAG_NAMES) as TagId[]
/** One tag's name on a row: "Fan favorite", not "Fan favorites" */
export const TAG_PILL: Record<TagId, string> = {
  ...TAG_NAMES,
  small: 'Small moment',
  fav: 'Fan favorite',
  bonus: 'Movie bonus episode',
}
/** The kinds of extras. They only show while movies are on. */
export const KIND_TAGS: readonly TagId[] = ['movies', 'ovas', 'specials', 'spinoffs']
export const isTagId = (t: unknown): t is TagId => typeof t === 'string' && Object.hasOwn(TAG_NAMES, t)

export interface Case {
  title: string
  /** Japanese TV episode numbers */
  eps: number[]
  tags: TagId[]
  thread?: string
  note?: string
  special?: string
  /** English (international) numbers, where known */
  en?: string
  manga?: string
  /** part names, one per episode, for cases told in parts */
  parts?: string[]
  /** longer episodes, in normal-episode units: { "11": 2 } */
  slots?: Record<string, number>
}

export interface Arc {
  title: string
  blurb: string
  cases: Case[]
}

export type SeriesId = 'mkk' | 'mk' | 'dr' | 'zt' | 'hz'

export interface Series {
  name: string
  note: string
  total: number
  unit: string
  units: string
  about?: string
  mins?: number
}

export interface Film {
  key: string
  type?: string | null
  series?: SeriesId
  n?: number
  label?: string
  title: string
  /** month it came out, like "April 1997" */
  out: string
  rel?: string
  /** the TV episode it came out after */
  after: number
  /** moved later on purpose, so it doesn't give away a twist */
  placeAfter?: number
  placeWhy?: string
  mins?: number
  note?: string
  story?: boolean
  pick?: boolean
  extra?: boolean
  tags: TagId[]
}

/** One row of extras: a single movie, or a run of episodes of one series. */
export interface Entry {
  series: SeriesId | null
  items: Film[]
  /** arc index */
  arc: number
  /** the case it comes after, in that arc */
  caseIndex: number
  /** last episode of that case */
  caseEnd: number
}

export interface ConanList {
  arcs: Arc[]
  films: Film[]
  series: Record<SeriesId, Series>
  dubEps: ReadonlySet<number>
  /** rows of extras after each case: key "arc-case", like "0-3" */
  entriesAfter: Record<string, Entry[]>
  entryOf: ReadonlyMap<Film, Entry>
  /** every episode number and extra key, as text */
  keys: ReadonlySet<string>
}

export const MIN_PER_SLOT = 24

interface RawList {
  arcs: Arc[]
  films: Film[]
  series: Record<SeriesId, Series>
  dubEps: number[]
}

/**
 * Places each movie and extra after the last case whose first episode is on or before its spot
 * (the episode it came out after, or a later one when it's moved on purpose). Extras at the same
 * spot keep the order they came out in, and a run of one series shares a row.
 */
export function buildList(raw: RawList): ConanList {
  const placed = new Map<string, { film: Film; idx: number; arc: number; caseIndex: number }[]>()
  raw.films.forEach((film, idx) => {
    const spot = film.placeAfter || film.after
    let at: { arc: number; caseIndex: number } | null = null
    raw.arcs.forEach((a, arc) =>
      a.cases.forEach((c, caseIndex) => {
        if (c.eps[0] <= spot) at = { arc, caseIndex }
      }),
    )
    if (!at) throw new Error(`No place for ${film.key}`)
    const { arc, caseIndex } = at
    const k = `${arc}-${caseIndex}`
    placed.set(k, [...(placed.get(k) ?? []), { film, idx, arc, caseIndex }])
  })

  const entriesAfter: Record<string, Entry[]> = {}
  const entryOf = new Map<Film, Entry>()
  for (const [k, list] of placed) {
    list.sort((a, b) => (a.film.placeAfter || a.film.after) - (b.film.placeAfter || b.film.after) || a.idx - b.idx)
    const out: Entry[] = []
    for (const { film, arc, caseIndex } of list) {
      const prev = out.at(-1)
      if (film.series && prev && prev.series === film.series) prev.items.push(film)
      else {
        const c = raw.arcs[arc].cases[caseIndex]
        out.push({ series: film.series ?? null, items: [film], arc, caseIndex, caseEnd: c.eps[c.eps.length - 1] })
      }
    }
    for (const e of out) for (const f of e.items) entryOf.set(f, e)
    entriesAfter[k] = out
  }

  const keys = new Set([
    ...raw.arcs.flatMap((a) => a.cases.flatMap((c) => c.eps.map(String))),
    ...raw.films.map((f) => f.key),
  ])
  return {
    arcs: raw.arcs,
    films: raw.films,
    series: raw.series,
    dubEps: new Set(raw.dubEps),
    entriesAfter,
    entryOf,
    keys,
  }
}

export const conanList = buildList(data as RawList)

/** Rows of an arc in order: each case, then the extras that come after it. */
export type Row = { kind: 'case'; c: Case; caseIndex: number } | { kind: 'entry'; entry: Entry }

export function arcRows(list: ConanList, arcIndex: number): Row[] {
  return list.arcs[arcIndex].cases.flatMap((c, caseIndex): Row[] => [
    { kind: 'case', c, caseIndex },
    ...(list.entriesAfter[`${arcIndex}-${caseIndex}`] ?? []).map((entry): Row => ({ kind: 'entry', entry })),
  ])
}
