// The courses I bought: which lesson is next, how far I am, and my first 100 videos. No React in here.
// Only the two courses' names are in this code. Their lessons are private: they come from my account.

export const COURSES = [
  { id: 'stage', name: 'STAGE Academy', by: 'Vinh Giang', about: 'Speaking and communication.' },
  { id: 'film', name: 'ماستركلاس صناعة المحتوى', by: 'Ahmed Abo Zaid', about: 'Content creation masterclass.' },
] as const
export type CourseId = (typeof COURSES)[number]['id']

export interface Lesson {
  id: string
  title: string
  /** Its own page in the course, or "" */
  url: string
  /** A main lesson, or an extra: a support video, or a Q&A video */
  kind: 'main' | 'support' | 'qa'
  /** Something to download, not a video */
  file: boolean
}
export interface Part {
  id: string
  title: string
  lessons: Lesson[]
}
export interface CourseLessons {
  /** The course's own page, or "" */
  url: string
  parts: Part[]
}
export type Lessons = Partial<Record<CourseId, CourseLessons>>

type Ids = ReadonlySet<string>
type Raw = Record<string, unknown>

const LONGEST_TITLE = 300
/** A tick keeps its lesson's id, so a longer one can't be a lesson either. */
export const LONGEST_ID = 100
const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, LONGEST_TITLE).trim() : '')
const items = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x)) : []

/** Only a normal https address becomes a link. */
function link(v: unknown): string {
  if (typeof v !== 'string') return ''
  try {
    const url = new URL(v)
    return url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

/** Lessons as they came from a file or the account, made good: broken ones and repeats are left out. */
export function cleanLessons(raw: unknown): Lessons {
  const from = (raw ?? {}) as Raw
  const seen = new Set<string>()
  const isNew = (id: string) => id !== '' && id.length <= LONGEST_ID && !seen.has(id) && !!seen.add(id)
  const out: Lessons = {}
  for (const { id: course } of COURSES) {
    const c = from[course] as Raw | null | undefined
    const partIds = new Set<string>()
    const parts = items(c?.parts).flatMap((p): Part[] => {
      const id = text(p.id)
      const title = text(p.title)
      if (!id || !title || partIds.has(id)) return []
      const lessons = items(p.lessons).flatMap((l): Lesson[] => {
        const name = text(l.title)
        const lessonId = text(l.id)
        if (!name || !isNew(lessonId)) return []
        const kind = l.kind === 'support' || l.kind === 'qa' ? l.kind : 'main'
        return [{ id: lessonId, title: name, url: link(l.url), kind, file: l.file === true }]
      })
      if (!lessons.length) return []
      partIds.add(id)
      return [{ id, title, lessons }]
    })
    if (parts.length) out[course] = { url: link(c?.url), parts }
  }
  return out
}

export const lessonsOf = (course: CourseLessons | undefined) => course?.parts.flatMap((p) => p.lessons) ?? []

/** How many of these lessons are in `ids` */
export const countIn = (lessons: readonly Lesson[], ids: Ids) => lessons.filter((l) => ids.has(l.id)).length

export function progress(course: CourseLessons, watched: Ids) {
  const lessons = lessonsOf(course)
  return { done: countIn(lessons, watched), total: lessons.length }
}

/**
 * The first main lesson that isn't done, or an extra right after the last one done before it. So a main
 * lesson is never skipped, and an extra I moved past never holds me back. When the main ones are all
 * done, it's what's left: the extras after the last one done, then the older ones, then the files.
 */
export function nextLesson(course: CourseLessons, watched: Ids): { part: Part; lesson: Lesson } | undefined {
  const all = course.parts.flatMap((part) => part.lessons.map((lesson) => ({ part, lesson })))
  const open = (x: (typeof all)[number]) => !watched.has(x.lesson.id)
  const video = (x: (typeof all)[number]) => open(x) && !x.lesson.file
  const main = all.findIndex((x) => video(x) && x.lesson.kind === 'main')
  const end = main < 0 ? all.length : main + 1
  const lastDone = all.findLastIndex((x, i) => i < end && !open(x) && !x.lesson.file)
  return all.slice(lastDone + 1, end).find(video) ?? all.find(video) ?? all.find(open)
}

export type Lamp = 'off' | 'half' | 'on'

/** A lamp for each part: on when all its lessons are done, half for the part the next lesson is in. */
export function lamps(course: CourseLessons, watched: Ids): Lamp[] {
  const now = nextLesson(course, watched)?.part
  return course.parts.map((p) => (countIn(p.lessons, watched) === p.lessons.length ? 'on' : p === now ? 'half' : 'off'))
}

export interface Row {
  lesson: Lesson
  extras: Lesson[]
}

/** A part's lessons for the list: each extra goes under the main lesson before it. */
export function rows(part: Part): Row[] {
  const out: Row[] = []
  for (const lesson of part.lessons) {
    const above = out.at(-1)
    if (lesson.kind !== 'main' && above?.lesson.kind === 'main' && !above.lesson.file) above.extras.push(lesson)
    else out.push({ lesson, extras: [] })
  }
  return out
}

/** "3 support videos and 4 Q&A videos" */
export function extrasText(extras: readonly Lesson[]): string {
  const say = (kind: Lesson['kind'], name: string) => {
    const n = extras.filter((l) => l.kind === kind).length
    return n ? [`${n} ${name} video${n === 1 ? '' : 's'}`] : []
  }
  return [...say('support', 'support'), ...say('qa', 'Q&A')].join(' and ')
}

/** Abo Zaid's challenge: post 100 videos. */
export const VIDEOS = 100

/** Each video I posted is kept as the moment I said so: two devices can add one each, and both count. */
export function cleanVideos(raw: unknown): string[] {
  const good = (v: unknown): v is string =>
    typeof v === 'string' && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString() === v
  return Array.isArray(raw) ? [...new Set(raw.filter(good))].sort().slice(0, VIDEOS) : []
}

export function addVideo(posted: readonly string[], now = new Date().toISOString()): string[] {
  let at = now
  while (posted.includes(at)) at = new Date(Date.parse(at) + 1).toISOString()
  return cleanVideos([...posted, at])
}

export const takeVideoBack = (posted: readonly string[]) => posted.slice(0, -1)
