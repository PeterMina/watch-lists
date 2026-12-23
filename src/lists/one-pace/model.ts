// Builds the One Pace list: every arc and every item to tick, in watching order.
// Pure data, no React, so it can be tested on its own.

import { joinAnd } from '../../shared/format'
import listJson from './data/onepace-list-2026-12-21.json'
import { ANIME_ONLY, EP_MIN, FILLER, FILMS, GAPS, PLACE_AFTER, type Film, type Gap } from './data/extras'

interface RawPart {
  slug: string
  n: number
  title: string
  ch: string
  ep: string
  min: number
  special: boolean
  dub: boolean
  extended: boolean
  g8: boolean
}
interface RawArc {
  slug: string
  title: string
  special: boolean
  ch: string
  ep: string
  min: number
  parts: RawPart[]
}
export interface ListData {
  source: string
  arcs: RawArc[]
}

export type ItemKind = 'part' | 'ep' | 'movie' | 'special'

export interface Item {
  /** kept the same as the old page, so saved ticks files still load */
  id: string
  kind: ItemKind
  n: number
  /** length in minutes */
  min: number
  arc: Arc
  title?: string
  ch?: string
  ep?: string
  /** an anime episode: its length is a guess */
  approx?: boolean
  special?: boolean
  extended?: boolean
  g8?: boolean
  year?: number
  note?: string
  /** place on the main path (One Pace only); not set for optional items */
  i?: number
}

export interface Versions {
  n: number
  dub: number
  extended: number
  g8: number
}

export interface Arc {
  slug: string
  /** arc number on the main path; null for extras and optional cards */
  num: number | null
  title: string
  ch?: string
  ep?: string
  min: number
  v: Versions | null
  /** not a numbered arc: One Pace extras, filler and movie cards */
  extra: boolean
  filler?: boolean
  movies?: boolean
  hasMovie?: boolean
  animeOnly?: boolean
  from?: number
  to?: number
  note?: string
  items: Item[]
  gap: Gap | null
  /** optional cards only: how many main-path items come before this card */
  pos?: number
}

export interface OnePaceList {
  arcs: Arc[]
  /** every item, optional ones too, in order */
  all: Item[]
  /** the main path: One Pace only, in order */
  items: Item[]
  byId: Record<string, Item>
  /** main path length in minutes */
  totalMin: number
  /** One Pace story arcs (without its extras) */
  storyArcCount: number
}

/** Optional cards (filler, movies and TV specials) are never on the main path. */
export const isOptional = (a: Arc): boolean => !!(a.filler || a.movies)

export const isScreen = (it: Item): boolean => it.kind === 'movie' || it.kind === 'special'

export const fillerName = (a: Arc): string => `Filler, episodes ${a.from}–${a.to}`

const arcMinutes = (a: Arc): number => a.items.reduce((s, it) => s + it.min, 0)

/** An arc's length: One Pace's own figure, plus the anime episodes that fill its gap. */
export function arcTotal(a: Arc): number {
  if (a.animeOnly || a.filler) return arcMinutes(a)
  return a.min + (a.gap ? (a.gap.to - a.gap.from + 1) * EP_MIN : 0)
}

export function itemLabel(it: Item): string {
  if (it.kind === 'ep') return `Episode ${it.n}`
  if (it.kind === 'movie') return `Movie ${it.n}`
  if (it.kind === 'special') return `TV special ${it.n}`
  return it.arc.extra ? (it.title ?? '') : `Part ${it.n}`
}

const versions = (ps: RawPart[]): Versions => ({
  n: ps.length,
  dub: ps.filter((p) => p.dub).length,
  extended: ps.filter((p) => p.extended).length,
  g8: ps.filter((p) => p.g8).length,
})

const epItem = (n: number, arc: Arc): Item => ({ id: `ep-${n}`, kind: 'ep', n, arc, min: EP_MIN, approx: true })

const partItem = (p: RawPart, arc: Arc): Item => ({
  id: p.slug,
  kind: 'part',
  n: p.n,
  title: p.title,
  ch: p.ch,
  ep: p.ep,
  min: p.min,
  special: p.special,
  extended: p.extended,
  g8: p.g8,
  arc,
})

/** Which anime episodes One Pace's own parts already use, to say so on the filler cards. */
function usedEpisodes(story: RawArc[]): Map<number, Set<string>> {
  const used = new Map<number, Set<string>>()
  for (const a of story) {
    for (const p of a.parts) {
      for (const m of String(p.ep || '').matchAll(/(\d+)(?:-(\d+))?/g)) {
        for (let e = +m[1]; e <= +(m[2] || m[1]); e++) {
          if (!used.has(e)) used.set(e, new Set())
          used.get(e)!.add(a.title)
        }
      }
    }
  }
  return used
}

function usedNote(used: Map<number, Set<string>>, from: number, to: number): string {
  const eps: number[] = []
  const arcs = new Set<string>()
  for (let e = from; e <= to; e++) {
    const titles = used.get(e)
    if (titles) {
      eps.push(e)
      titles.forEach((t) => arcs.add(t))
    }
  }
  if (!eps.length) return ''
  const runs: [number, number][] = []
  for (const e of eps) {
    const r = runs[runs.length - 1]
    if (r && e === r[1] + 1) r[1] = e
    else runs.push([e, e])
  }
  const text = joinAnd(runs.map(([a, b]) => (a === b ? `${a}` : b === a + 1 ? `${a}, ${b}` : `${a} to ${b}`)))
  return ` One Pace already uses some of episode${eps.length > 1 ? 's' : ''} ${text}, in ${joinAnd([...arcs])}.`
}

/** One card for the movies and TV specials that come after one arc. */
function filmArc(ms: Film[]): Arc {
  const groups: { kind: Film['kind']; nums: number[] }[] = []
  for (const m of ms) {
    const g = groups[groups.length - 1]
    if (g && g.kind === m.kind) g.nums.push(m.n)
    else groups.push({ kind: m.kind, nums: [m.n] })
  }
  const title = groups
    .map((g) => {
      const one = g.kind === 'movie' ? 'Movie' : 'TV special'
      return g.nums.length === 1 ? `${one} ${g.nums[0]}` : `${one}s ` + g.nums.join(', ').replace(/, (\d+)$/, ' and $1')
    })
    .join(', ')
  const id = (m: Film) => (m.kind === 'movie' ? 'movie-' : 'special-') + m.n
  const arc: Arc = {
    slug: 'films-' + ms.map(id).join('-'),
    num: null,
    title,
    min: ms.reduce((s, m) => s + m.min, 0),
    v: null,
    extra: true,
    movies: true,
    hasMovie: ms.some((m) => m.kind === 'movie'),
    items: [],
    gap: null,
  }
  for (const m of ms) {
    arc.items.push({ id: id(m), kind: m.kind, n: m.n, title: m.title, year: m.year, note: m.note, min: m.min, arc })
  }
  return arc
}

/** A One Pace extra (a one-off special that isn't a story arc). */
function extraArc(s: RawArc): Arc {
  const arc: Arc = {
    slug: s.slug,
    num: null,
    title: s.title,
    ch: s.ch,
    ep: s.ep,
    min: s.min,
    v: versions(s.parts),
    extra: true,
    items: [],
    gap: null,
  }
  for (const p of s.parts) arc.items.push(partItem(p, arc))
  return arc
}

export function buildList(data: ListData): OnePaceList {
  const story = data.arcs.filter((a) => !a.special)
  const extras = data.arcs.filter((a) => a.special)
  const used = usedEpisodes(story)
  const arcs: Arc[] = []
  let num = 0

  const pushFiller = (after: string, late: boolean) => {
    for (const f of FILLER.filter((x) => x.after === after && !!x.late === late)) {
      const arc: Arc = {
        slug: `filler-${f.from}`,
        num: null,
        title: f.title,
        min: 0,
        from: f.from,
        to: f.to,
        note: f.note + usedNote(used, f.from, f.to),
        extra: true,
        filler: true,
        v: null,
        items: [],
        gap: null,
      }
      for (let n = f.from; n <= f.to; n++) {
        arc.items.push({ id: `filler-ep-${n}`, kind: 'ep', n, arc, min: EP_MIN, approx: true })
      }
      arcs.push(arc)
    }
  }
  const pushFilms = (after: string) => {
    const ms = FILMS.filter((m) => m.after === after)
    if (ms.length) arcs.push(filmArc(ms))
  }

  for (const a of story) {
    num += 1
    const arc: Arc = {
      slug: a.slug,
      num,
      title: a.title,
      ch: a.ch,
      ep: a.ep,
      min: a.min,
      v: versions(a.parts),
      extra: false,
      items: [],
      gap: null,
    }
    for (const p of a.parts) arc.items.push(partItem(p, arc))
    const g = GAPS[a.slug]
    if (g) {
      arc.gap = g
      for (let n = g.from; n <= g.to; n++) arc.items.push(epItem(n, arc))
    }
    arcs.push(arc)
    for (const s of extras.filter((x) => PLACE_AFTER[x.slug] === a.slug)) arcs.push(extraArc(s))
    pushFiller(a.slug, false)
    pushFilms(a.slug)
    pushFiller(a.slug, true)
  }

  num += 1
  const elbaph: Arc = {
    slug: ANIME_ONLY.slug,
    num,
    title: ANIME_ONLY.title,
    ch: '',
    ep: `${ANIME_ONLY.from}-${ANIME_ONLY.to}`,
    min: 0,
    v: null,
    extra: false,
    animeOnly: true,
    items: [],
    gap: null,
  }
  for (let n = ANIME_ONLY.from; n <= ANIME_ONLY.to; n++) elbaph.items.push(epItem(n, elbaph))
  arcs.push(elbaph)
  pushFilms(ANIME_ONLY.slug)
  for (const s of extras.filter((x) => !PLACE_AFTER[x.slug])) arcs.push(extraArc(s))

  const all = arcs.flatMap((a) => a.items)
  const items = arcs.filter((a) => !isOptional(a)).flatMap((a) => a.items)
  items.forEach((it, i) => (it.i = i))
  let seen = 0
  for (const a of arcs) {
    if (isOptional(a)) a.pos = seen
    else seen += a.items.length
  }

  return {
    arcs,
    all,
    items,
    byId: Object.fromEntries(all.map((it) => [it.id, it])),
    totalMin: arcs.filter((a) => !isOptional(a)).reduce((s, a) => s + arcTotal(a), 0),
    storyArcCount: story.length,
  }
}

/** The list as it is shipped with the site. */
export const onePaceList: OnePaceList = buildList(listJson as ListData)
