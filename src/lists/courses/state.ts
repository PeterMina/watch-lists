// My courses, as kept in this browser, in my account, and in a file: the lessons themselves (they're
// private, so they aren't in this code), and what I did with them.

import { longDay, plural } from '../../shared/format'
import { readStored } from '../../shared/storage'
import { makeTicksFile } from '../../shared/ticksFile'
import { mergeSetting } from '../../sync/merge'
import {
  cleanLessons,
  cleanVideos,
  countIn,
  COURSES,
  lamps,
  LONGEST_ID,
  lessonsOf,
  nextLesson,
  progress,
  type CourseId,
  type Lamp,
  type Lessons,
} from './model'

export const STORAGE_KEY = 'my-courses-v1'

export interface CoursesState {
  lessons: Lessons
  /** Lessons I finished */
  watched: ReadonlySet<string>
  /** Vinh Giang's lessons that I practiced */
  tried: ReadonlySet<string>
  /** My first 100 videos: when I posted each one */
  posted: readonly string[]
}

const ids = (v: unknown) =>
  new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x && x.length <= LONGEST_ID) : [])

/**
 * Turns whatever is stored into a good state. A tick whose lesson isn't in the lessons stays: the lessons
 * can change (they come from a file), and that must never take my progress away. It just isn't counted.
 */
export function parseState(stored: unknown): CoursesState {
  const s = (stored ?? {}) as Record<string, unknown>
  return {
    lessons: cleanLessons(s.lessons),
    watched: ids(s.watched),
    tried: ids(s.tried),
    posted: cleanVideos(s.posted),
  }
}

export const serializeState = (s: CoursesState) => ({
  lessons: s.lessons,
  watched: [...s.watched],
  tried: [...s.tried],
  posted: [...s.posted],
})

/** Everything "Clear" takes away. */
export const tickCount = (s: CoursesState) => s.watched.size + s.tried.size + s.posted.length

/** Clears what I did, and keeps the lessons: without them the page would be empty. */
export const clearTicks = (s: CoursesState): CoursesState => ({ ...parseState(null), lessons: s.lessons })

/** Each course's lessons are one setting, but a side that has none never takes the other side's away. */
export function mergeLessons(base: Lessons | undefined, here: Lessons, there: Lessons): Lessons {
  const out: Lessons = {}
  for (const { id } of COURSES) {
    const [b, h, t] = [base?.[id], here[id], there[id]]
    const course = h && t ? mergeSetting(b && { value: b }, h, t) : (h ?? t)
    if (course) out[id] = course
  }
  return out
}

const allLessons = (lessons: Lessons) => COURSES.flatMap((c) => lessonsOf(lessons[c.id]))

/** The file "Save my ticks to a file" makes. It holds the lessons too, so it's a full copy. */
export function fileOf(s: CoursesState, today?: string) {
  const { watched, ...rest } = serializeState(s)
  return { ...makeTicksFile('My Courses', 'my-courses', watched, rest, today), count: tickCount(s) }
}

type FileResult =
  { ok: false; message: string } | { ok: true; message: string; count: number; keeps: boolean; state: CoursesState }

/**
 * Reads a file into a new state. It changes nothing itself. With only lessons in it, they're the newer
 * ones: they take the place of mine, course by course, and my ticks stay (`keeps`), so there's nothing to
 * ask. With ticks in it, it's a copy I saved: the ticks take the place of mine, and its lessons are only
 * used for a course I don't have, so an old copy never brings old lessons back.
 */
export function readFile(have: CoursesState, fileName: string, content: string): FileResult {
  const no = (why: string): FileResult => ({ ok: false, message: `${why} Nothing changed.` })
  let data: Record<string, unknown> | null = null
  try {
    data = JSON.parse(content) as Record<string, unknown> | null
  } catch {
    // not JSON: handled below
  }
  const incoming = parseState(data)
  const inFile = allLessons(incoming.lessons)
  const hasTicks = Array.isArray(data?.watched)
  if (!inFile.length && !hasTicks) return no(`"${fileName}" isn't a file from this page.`)

  // cleaned again: the same id in both courses counts once
  const lessons = cleanLessons(
    hasTicks ? { ...incoming.lessons, ...have.lessons } : { ...have.lessons, ...incoming.lessons },
  )
  const now = allLessons(lessons)
  const from = `from "${fileName}"`
  if (!hasTicks) {
    const lost = countIn(allLessons(have.lessons), have.watched) - countIn(now, have.watched)
    const kept =
      lost > 0
        ? `Your ticks are kept, but ${lost} of them ${lost === 1 ? "doesn't" : "don't"} match any lesson now.`
        : 'Your ticks are kept.'
    const message = `Loaded ${plural(inFile.length, 'lesson')} ${from}. ${kept}`
    return { ok: true, message, count: tickCount(have), keeps: true, state: { ...have, lessons } }
  }
  if (incoming.watched.size && !countIn(now, incoming.watched))
    return no(`None of the ticks in "${fileName}" match these lessons.`)
  const count = tickCount(incoming)
  const added = now.length - allLessons(have.lessons).length
  const what = [...(added ? [plural(added, 'lesson')] : []), plural(count, 'tick')].join(' and ')
  const when = longDay(data?.saved)
  const message = `Loaded ${what} ${from}${when && `, saved on ${when}`}.`
  return { ok: true, message, count, keeps: false, state: { ...incoming, lessons } }
}

export interface CourseSummary {
  id: CourseId
  name: string
  /** The next lesson's title, or null when all are done */
  next: string | null
  done: number
  total: number
  lamps: Lamp[]
}

/** For the home page card. It holds lesson titles, so it's only shown to me. */
export const coursesSummary = (s: CoursesState): CourseSummary[] =>
  COURSES.flatMap(({ id, name }) => {
    const course = s.lessons[id]
    if (!course) return []
    return [
      {
        id,
        name,
        next: nextLesson(course, s.watched)?.lesson.title ?? null,
        ...progress(course, s.watched),
        lamps: lamps(course, s.watched),
      },
    ]
  })

export const readCoursesState = () => parseState(readStored(STORAGE_KEY))
