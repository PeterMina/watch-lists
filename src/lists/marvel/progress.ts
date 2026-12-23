// Where you are in the Marvel list: what's next, what's done and how long is left.

import { formatMinutes, plural } from '../../shared/format'
import type { MarvelList, Order, Section, SwitchId, Title } from './model'

export interface MarvelState {
  watched: ReadonlySet<string>
  order: Order
  switches: readonly SwitchId[]
}

export interface SectionStat {
  hidden: boolean
  done: boolean
  current: boolean
  /** titles that show and are out */
  count: number
  doneCount: number
  meta: string
}

export interface MarvelProgress {
  sections: Section[]
  stats: SectionStat[]
  next: Title | null
  /** index of the section holding Next up, or -1 */
  current: number
  nothingTicked: boolean
  total: number
  done: number
  totalMin: number
  doneMin: number
  /** titles that show but have no running time in the sources */
  noTime: number
  /** true when every title without a time is a show season */
  noTimeAllSeasons: boolean
}

export const shown = (s: Pick<MarvelState, 'switches'>, t: Title) => s.switches.includes(t.switch)
/** shows, is out, and can be ticked */
export const countable = (s: Pick<MarvelState, 'switches'>, t: Title) => shown(s, t) && !t.coming

/** "6 movies and 2 short films, about 12 h 32 min. You've watched 3." */
export function sectionMeta(items: Title[], watched: ReadonlySet<string>): string {
  const n = (kind: Title['kind']) => items.filter((t) => t.kind === kind).length
  const parts = [
    n('movie') && plural(n('movie'), 'movie'),
    n('season') && plural(n('season'), 'show season'),
    n('special') && plural(n('special'), 'special'),
    n('short') && plural(n('short'), 'short film'),
  ].filter((x): x is string => Boolean(x))
  const min = items.reduce((m, t) => m + (t.minutes ?? 0), 0)
  const done = items.filter((t) => watched.has(t.id)).length
  const and = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0]
  return `${and}${min ? `, ${formatMinutes(min, true)}` : ''}. ${done ? `You've watched ${done}.` : 'Nothing watched yet.'}`
}

export function getProgress(list: MarvelList, s: MarvelState): MarvelProgress {
  const sections = s.order === 'story' ? list.story : list.release
  const order: { t: Title; section: number }[] = []
  const stats: SectionStat[] = sections.map((sec, i) => {
    const items = sec.items.filter((t) => countable(s, t))
    for (const t of items) order.push({ t, section: i })
    const doneCount = items.filter((t) => s.watched.has(t.id)).length
    return {
      hidden: !sec.items.some((t) => shown(s, t)),
      done: items.length > 0 && doneCount === items.length,
      current: false,
      count: items.length,
      doneCount,
      meta: items.length ? sectionMeta(items, s.watched) : 'Nothing out yet.',
    }
  })

  // next up: the first unticked title after the last ticked one, so a skipped title never blocks you
  let last = -1
  order.forEach((o, k) => {
    if (s.watched.has(o.t.id)) last = k
  })
  const nextAt = order[last + 1] ?? null
  const current = nextAt ? nextAt.section : -1
  if (current >= 0) stats[current].current = true

  const all = order.map((o) => o.t)
  const doneTitles = all.filter((t) => s.watched.has(t.id))
  const mins = (ts: Title[]) => ts.reduce((m, t) => m + (t.minutes ?? 0), 0)
  return {
    sections,
    stats,
    next: nextAt?.t ?? null,
    current,
    nothingTicked: last < 0,
    total: all.length,
    done: doneTitles.length,
    totalMin: mins(all),
    doneMin: mins(doneTitles),
    noTime: all.filter((t) => t.minutes === null).length,
    noTimeAllSeasons: all.every((t) => t.minutes !== null || t.kind === 'season'),
  }
}

/** rounded to the hour once it's an hour or more: "128 h", "45 min" */
const hours = (min: number) => (min < 60 ? `${min} min` : `${Math.round(min / 60)} h`)

/** "3 of 57 watched" */
export const progressText = (p: MarvelProgress) => (p.total ? `${p.done} of ${p.total} watched` : 'Nothing to show')

/** "About 6 h watched and 128 h left." */
export function progressSub(p: MarvelProgress): string {
  if (!p.total) return 'Every switch is off. Turn one on below.'
  const left = p.totalMin - p.doneMin
  const time =
    p.done === p.total
      ? `All watched: about ${hours(p.totalMin)} in all.`
      : p.doneMin
        ? `About ${hours(p.doneMin)} watched and ${hours(left)} left.`
        : `About ${hours(p.totalMin)} to watch.`
  const missing = !p.noTime
    ? ''
    : p.noTimeAllSeasons
      ? " Shows aren't in the hours: the sources give no running time for a whole season."
      : ` ${p.noTime === 1 ? 'One title has' : `${p.noTime} titles have`} no running time in the sources, so ${p.noTime === 1 ? "it isn't" : "they aren't"} counted.`
  return time + missing
}

/** The line under the bar of stops. Returns parts so the section's name can be bold. */
export function whereText(p: MarvelProgress): { before: string; bold?: string; after?: string } {
  const shownCount = p.stats.filter((st) => !st.hidden).length
  if (p.current < 0) {
    if (!shownCount) return { before: 'Every switch is off, so nothing shows.' }
    if (p.done === p.total) return { before: `All done: ${plural(p.total, 'title')} watched.` }
    return { before: 'You reached the end of the list. Some titles above are still unticked.' }
  }
  const sec = p.sections[p.current]
  const st = p.stats[p.current]
  if (p.nothingTicked) return { before: 'Start with ', bold: sec.title, after: '.' }
  return { before: 'You are in ', bold: sec.title, after: `. ${st.doneCount} of ${st.count} watched.` }
}

/** For the home page card: "Thor (2011)" */
export const summaryNext = (next: Title | null) => (next ? `${next.name} (${next.released.slice(0, 4)})` : null)
