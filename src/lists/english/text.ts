// The words on the English Log page.

import { formatMinutes, plural } from '../../shared/format'
import {
  FILTERS,
  type EnglishProgress,
  type FilterId,
  type Group,
  type Lesson,
  type NextLesson,
  type SearchResult,
} from './model'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "2025-08" -> "Aug 2025" */
const monthText = (month: string) => `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`

/** "Po Meets Shifu", or "Lesson from Oct 2023", or "Kung Fu Panda lesson" */
export function lessonName(g: Group, l: Lesson): string {
  if (l.scene) return l.scene
  return l.month ? `Lesson from ${monthText(l.month)}` : `${g.name} lesson`
}

/** "19 min, Aug 2025, advanced". The month isn't said twice when it's already the name. */
export function lessonMeta(l: Lesson): string {
  return [formatMinutes(l.minutes), l.scene && l.month && monthText(l.month), l.level, l.note]
    .filter(Boolean)
    .join(', ')
}

/** For screen readers, and never the same twice in a group: "Avengers, Endgame, Dec 2026" */
export function tickLabel(g: Group, l: Lesson): string {
  return [l.scene || l.month ? g.name : '', lessonName(g, l), l.scene && l.month && monthText(l.month)]
    .filter(Boolean)
    .join(', ')
}

/** "Movie, 2 h 40 min" */
export const groupMeta = (g: Group) => `${g.kind === 'movie' ? 'Movie' : 'Series'}, ${formatMinutes(g.minutes)}`

/** "7 lessons", "2 of 7 watched", or "Watched" for a single one */
export function groupCount(g: Group, done: number): string {
  if (!done) return plural(g.lessons.length, 'lesson')
  return g.lessons.length === 1 ? 'Watched' : `${done} of ${g.lessons.length} watched`
}

/** Under the name in Next up: "Po Meets Shifu. 19 minutes." and "Lesson 3 of 7." */
export function nextLines({ group, lesson, number }: NextLesson): string[] {
  const name = lessonName(group, lesson)
  return [
    `${name}${/[.!?]$/.test(name) ? '' : '.'} ${plural(lesson.minutes, 'minute')}.`,
    `Lesson ${number} of ${group.lessons.length}.`,
  ]
}

export const progressText = (p: EnglishProgress) =>
  `${p.done} of ${p.total} lessons watched. You started ${p.started} of ${p.groups} movies and series.`

/** The line under the search box. It never says RealLife has no lesson: only their YouTube channel was read. */
export function resultText(r: SearchResult, filter: FilterId, query: string): string {
  const typed = `“${query.trim()}”`
  const none = `No ${typed} lesson found on RealLife’s YouTube channel.`
  if (r.found === 'none') return none
  if (r.found === 'close') return `${none} These are close:`
  if (r.found === 'elsewhere')
    return `Nothing in ${FILTERS.find((f) => f.id === filter)!.name} for ${typed}. In the whole list:`
  const n = r.groups.length
  const groups =
    r.found === 'match' && n === 1
      ? '1 match'
      : filter === 'movies'
        ? plural(n, 'movie')
        : filter === 'series'
          ? `${n} series`
          : `${n} movies and series`
  const lessons = r.groups.reduce((sum, g) => sum + g.lessons.length, 0)
  return `${groups}, ${plural(lessons, 'lesson')}.`
}

/** For the home page card: "Kung Fu Panda, Po Meets Shifu". Null only when every lesson is watched. */
export function summaryNext(p: EnglishProgress): string | null {
  if (p.next) {
    const { group, lesson } = p.next
    if (lesson.scene) return `${group.name}, ${lesson.scene}`
    return lesson.month ? `${group.name}, lesson from ${monthText(lesson.month)}` : lessonName(group, lesson)
  }
  return p.done === p.total ? null : 'Pick a movie or series'
}
