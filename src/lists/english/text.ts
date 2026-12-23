// The words on the English Log page.

import { formatMinutes, plural } from '../../shared/format'
import {
  doneIn,
  FILTERS,
  nextIn,
  type EnglishProgress,
  type FilterId,
  type Group,
  type Lesson,
  type NextLesson,
  type SearchResult,
  type ShelfId,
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

const kindText = (g: Group) => (g.kind === 'movie' ? 'Movie' : 'Series')

/** "7 lessons", "2 of 7 watched", "watched" */
function countText(g: Group, done: number): string {
  if (!done) return plural(g.lessons.length, 'lesson')
  return done === g.lessons.length ? 'watched' : `${done} of ${g.lessons.length} watched`
}

/** Under a name in the list: "Movie, 7 lessons" */
export const cardText = (g: Group, done: number) => `${kindText(g)}, ${countText(g, done)}`

/** Under a name in Watching now: "2 of 7 watched. Next: Po Meets Shifu" */
export function nowText(g: Group, watched: ReadonlySet<string>): string {
  const next = nextIn(g, watched)
  if (!next) return g.lessons.length === 1 ? 'Watched' : `All ${g.lessons.length} watched`
  return `${doneIn(g, watched)} of ${g.lessons.length} watched. Next: ${lessonName(g, next)}`
}

/** On a ticket: "Movie, 1 h 30 min" and "4 lessons, all watched" */
export function ticketLines(g: Group, done: number): string[] {
  const n = g.lessons.length
  const count = done < n ? countText(g, done) : `${plural(n, 'lesson')}, ${n > 1 ? 'all ' : ''}watched`
  return [`${kindText(g)}, ${formatMinutes(g.minutes)}`, count]
}

/** Under the name of an open one. It says where it goes when you close it, if that's another tab. */
export function panelText(g: Group, done: number, shelf: ShelfId): string {
  const finished = done === g.lessons.length
  const text = `${cardText(g, done)}, ${formatMinutes(g.minutes)}.`
  if (finished && shelf !== 'done') return `${text} Its ticket is in Watched.`
  if (!finished && shelf === 'done') return `${text} It’s back in To watch.`
  return text
}

/** On the sign: "Po Meets Shifu, 19 min. Lesson 3 of 7." */
export const nextLine = ({ group, lesson, number }: NextLesson) =>
  `${lessonName(group, lesson)}, ${formatMinutes(lesson.minutes)}. Lesson ${number} of ${group.lessons.length}.`

export const progressText = (p: EnglishProgress) => `${p.done} of ${p.total} lessons watched`

/** The line under the search box. It never says RealLife has no lesson: only their YouTube channel was read. */
export function resultText(r: SearchResult, filter: FilterId, query: string): string {
  const typed = `“${query.trim()}”`
  const none = `No ${typed} lesson found on RealLife’s YouTube channel.`
  if (r.found === 'none') return none
  if (r.found === 'close') return `${none} These are close:`
  if (r.found === 'elsewhere')
    return `Nothing in ${FILTERS.find((f) => f.id === filter)!.name} for ${typed}. In the whole list:`
  const n = r.groups.length
  if (!n)
    return `You started everything in ${filter === 'all' ? 'the list' : FILTERS.find((f) => f.id === filter)!.name}.`
  const groups =
    r.found === 'match' && n === 1
      ? '1 match'
      : filter === 'movies'
        ? plural(n, 'movie')
        : filter === 'series'
          ? `${n} series`
          : n === 1
            ? `1 ${r.groups[0].kind}`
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
