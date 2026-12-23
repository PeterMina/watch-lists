// Every piece of text on a Conan Pace row, worked out from the data. Same words as the old page.

import { plural } from '../../shared/format'
import {
  KIND_TAGS,
  MIN_PER_SLOT,
  TAG_PILL,
  type Case,
  type ConanList,
  type Entry,
  type Film,
  type TagId,
} from './model'

/** "about 45 min", "about 1.5 h", "about 12 h": half hours under 10 h, whole hours after */
export function fmtMin(m: number): string {
  if (m < 60) return `about ${m} min`
  const h = m / 60
  return `about ${h < 10 ? (Math.round(h * 2) / 2).toString() : Math.round(h)} h`
}

export const hours = (slots: number) => fmtMin(slots * MIN_PER_SLOT)
export const runtime = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`)
export const epRange = (eps: number[]) =>
  eps.length === 1 ? `Episode ${eps[0]}` : `Episodes ${eps[0]}–${eps[eps.length - 1]}`
export const slotsOf = (c: Case, ep: number) => c.slots?.[ep] || 1
export const caseSlots = (c: Case) => c.eps.reduce((s, e) => s + slotsOf(c, e), 0)

/** "movie" only when every one counted is a movie */
export const filmWord = (allMovies: boolean) => (allMovies ? 'movie' : 'extra')
export const filmLabel = (f: Film) => f.label || `Movie ${f.n}`
/** Magic File 1 has no subtitle, so its name is said once */
export const filmName = (f: Film) => (f.title === filmLabel(f) ? f.title : `${filmLabel(f)}: ${f.title}`)

const KIND: Record<string, string> = {
  movie: 'Movie',
  ova: 'OVA',
  tv: 'TV special',
  recap: 'Recap',
  planet: 'Planetarium special',
  guest: 'Crossover',
  edu: 'Educational OVA',
  web: 'Web short',
  '3d': '3D movie',
}

export function kindOf(f: Film): string {
  if (f.story) return 'Story movie'
  if (f.pick) return 'Top pick'
  if (f.type && KIND[f.type]) return KIND[f.type]
  if (f.type === 'drama' || f.series === 'dr') return 'Live action'
  if (f.series === 'zt' || f.series === 'hz') return 'Spin-off series'
  return f.series ? 'Magic Kaito' : 'Just for fun'
}

export function released(f: Film): string {
  if (f.rel) return f.rel
  if (f.type === 'tv' || f.type === 'drama') return `On TV ${f.out}`
  if (f.type === 'planet') return `In planetariums from ${f.out}`
  if (f.type === 'edu' || f.type === 'ova') return `Out on video ${f.out}`
  return `In cinemas ${f.out}`
}

/** "October 2014 to March 2015", or "April to September 2015" in one year */
export function monthSpan(items: Film[]): string {
  const a = items[0].out
  const b = items[items.length - 1].out
  if (a === b) return a
  const [ma, ya] = a.split(' ')
  const [mb, yb] = b.split(' ')
  return ya === yb ? `${ma} to ${mb} ${yb}` : `${a} to ${b}`
}

export function entryTitle(list: ConanList, e: Entry): string {
  const it = e.items
  if (!e.series) return filmName(it[0])
  const s = list.series[e.series]
  if (it.length === s.total) return `${s.name}: all ${s.total} ${s.units}`
  if (it.length === 1) return `${s.name}, ${s.unit} ${it[0].n}: ${it[0].title}`
  return `${s.name}, ${s.units} ${it[0].n}–${it[it.length - 1].n}`
}

export const entryWhen = (e: Entry) => (e.series ? `On TV ${monthSpan(e.items)}` : released(e.items[0]))

/** The dot on a row: main story, then small moment, then fan favorite, else side story */
export const markOf = (c: Case) =>
  c.tags.includes('main') ? 'main' : c.tags.includes('small') ? 'extra' : c.tags.includes('fav') ? 'fav' : 'side'

export const casePills = (c: Case): string[] => c.tags.map((t) => TAG_PILL[t])
export const entryPills = (e: Entry): string[] =>
  e.items[0].tags.filter((t: TagId) => !KIND_TAGS.includes(t)).map((t) => TAG_PILL[t])

export const caseInfo = (c: Case) =>
  [epRange(c.eps), c.special, c.en ? `EN ${c.en}` : null, c.manga].filter(Boolean).join(', ')

export const inDub = (list: ConanList, c: Case) => c.eps.every((e) => list.dubEps.has(e))

/** What a case's episode button is called: the case, and the part when it has parts */
export const epTitle = (c: Case, k: number) => (c.parts ? `${c.title} (${c.parts[k]})` : c.title)

export function entryInfo(list: ConanList, e: Entry): string {
  const f = e.items[0]
  const kind = kindOf(f)
  if (e.series) {
    const s = list.series[e.series]
    return `${kind}. ${s.about || 'A spin-off about Kaitou Kid.'} ${entryWhen(e)}.`
  }
  return `${kind}. ${released(f)}.${f.type === 'movie' ? ' Not from the manga.' : ''}`
}

export const entryNote = (list: ConanList, e: Entry) => (e.series ? list.series[e.series].note : e.items[0].note)

export function entryTime(e: Entry): string {
  const mins = e.items.reduce((m, x) => m + (x.mins || 0), 0)
  if (!mins) return ''
  return e.series ? fmtMin(mins) : runtime(mins)
}

/** The arc line under each title */
export const arcMeta = (s: { eps: number; nf: number; slots: number; fm: number; done: number; allMovies: boolean }) =>
  `${plural(s.eps, 'episode')}${s.nf ? ` and ${plural(s.nf, filmWord(s.allMovies))}` : ''}, ` +
  `${fmtMin(s.slots * MIN_PER_SLOT + s.fm)}${s.done ? `. Watched ${s.done} of ${s.eps} episodes` : ''}`

/** The "Every movie and extra, in order" cards: one per row of extras, in the order they came out */
export function gridEntries(list: ConanList) {
  return list.films
    .filter((f) => list.entryOf.get(f)?.items[0] === f)
    .map((f) => {
      const e = list.entryOf.get(f)!
      return {
        key: f.key,
        title: entryTitle(list, e),
        when: `${kindOf(f)}. ${entryWhen(e)}, ${e.items.length > 1 ? 'starting ' : ''}after TV episode ${f.after}.`,
        arc: e.arc,
        arcText: `arc ${e.arc + 1}, ${list.arcs[e.arc].title}`,
        after:
          `, after episode ${e.caseEnd}.` +
          (f.placeAfter ? ' ' + (f.placeWhy || "Moved later on purpose, so it doesn't give away a twist.") : ''),
      }
    })
}
