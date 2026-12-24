// برنامج النهاردة: an episode for every day of the Coptic year, and a few for days that move.

import { daysIn, easterOf, isoOf, plusDays, type CopticDay } from './calendar'
import { ar } from './text'
import raw from './data/elnaharda-2026-12-25.json'

export interface Video {
  /** YouTube's id */
  video: string
  seconds: number
}

export interface Episode extends Video {
  /** The tick's id: "4-15" for 15 كيهك, or a name, like "easter" */
  id: string
  /** Another episode for the same day, from another year of the programme. The day still has one tick. */
  second?: Video
}

export interface DayEpisode extends Episode {
  day: number
  /** Who and what the church remembers that day */
  names: string[]
  /** One of the feasts of the Lord, or another big one */
  feast?: boolean
}

export interface Month {
  /** 1 (توت) to 13 (النسيء) */
  number: number
  name: string
  /** Its name in Coptic */
  coptic: string
  days: DayEpisode[]
}

export interface MovingEpisode extends Episode {
  name: string
  /** Days from Easter. Without it, it's New Year's Day. */
  easter?: number
}

interface RawDay extends Video {
  second?: Video
  names: string[]
  feast?: boolean
}
interface RawYear {
  checked: string
  months: { name: string; coptic: string; days: RawDay[] }[]
  moving: MovingEpisode[]
}

const { checked, months, moving } = raw as RawYear

/** The day the episodes were read from YouTube */
export const CHECKED = checked
export const MONTHS: Month[] = months.map((m, i) => ({
  ...m,
  number: i + 1,
  days: m.days.map((d, j) => ({ ...d, id: `${i + 1}-${j + 1}`, day: j + 1, names: d.names.map(ar) })),
}))
export const MOVING = moving

export const DAYS = MONTHS.flatMap((m) => m.days)
const ids: ReadonlySet<string> = new Set([...DAYS, ...MOVING].map((e) => e.id))
export const isKnown = (id: unknown): id is string => typeof id === 'string' && ids.has(id)

export const videosOf = (e: Episode): Video[] => (e.second ? [e, e.second] : [e])
export const videoLink = ({ video }: Video) => `https://www.youtube.com/watch?v=${video}`

/** The episode of a day. 6 النسيء comes once in four years, and has none. */
export const episodeOn = ({ month, day }: CopticDay): DayEpisode | undefined => MONTHS[month - 1].days[day - 1]

export const countIn = (episodes: readonly Episode[], watched: ReadonlySet<string>) =>
  episodes.filter((e) => watched.has(e.id)).length

/** Easter falls near the end of the Coptic year, New Year's Day near its start. Both are in the same everyday year. */
export const movingDates = (copticYear: number): (MovingEpisode & { date: string })[] =>
  MOVING.map((e) => {
    const year = copticYear + 284
    return { ...e, date: e.easter === undefined ? `${year}-01-01` : plusDays(easterOf(year), e.easter) }
  }).sort((a, b) => a.date.localeCompare(b.date))

const christmas = MONTHS[3].days[28]

/** What else a day is: a day that moves, or Christmas. It's on 29 كيهك, but in the year after a leap year the church
    keeps it on 28 كيهك, so that it stays on 7 January. */
export const alsoOn = (day: CopticDay): (Episode & { name: string })[] =>
  day.year % 4 === 0 && day.month === 4 && day.day === 28
    ? [{ ...christmas, name: christmas.names[0] }]
    : movingDates(day.year).filter((e) => e.date === isoOf(day))

/** The everyday date of each day in a month, this Coptic year. */
export const datesOf = (year: number, month: number) =>
  Array.from({ length: daysIn(year, month) }, (_, i) => isoOf({ year, month, day: i + 1 }))
