// Brilliant's learning paths and their courses. A course can be in more than one path: it's one tick,
// and it counts once. No React in here.

export const SUBJECTS = [
  { id: 'Math', name: 'Math' },
  { id: 'Programming', name: 'CS' },
  { id: 'Data', name: 'Data' },
  { id: 'Science', name: 'Science' },
] as const
export type SubjectId = (typeof SUBJECTS)[number]['id']

export interface Course {
  slug: string
  name: string
}

export interface Path {
  id: string
  name: string
  subject: SubjectId
  courses: Course[]
}

export interface RawPaths {
  checked: string
  paths: { id: string; name: string; subject: string; courses: Course[] }[]
}

export interface BrilliantList {
  checked: string
  paths: Path[]
  /** Every course once */
  courses: ReadonlySet<string>
}

export interface BrilliantState {
  watched: ReadonlySet<string>
  /** The path you ticked last: Next up stays with it until it's finished. */
  last: string
}

export const buildList = (raw: RawPaths): BrilliantList => ({
  checked: raw.checked,
  paths: raw.paths as Path[],
  courses: new Set(raw.paths.flatMap((p) => p.courses.map((c) => c.slug))),
})

export const courseUrl = (slug: string) => `https://brilliant.org/courses/${slug}/`

type Ticks = ReadonlySet<string>

export const doneIn = (path: Path, watched: Ticks) => path.courses.filter((c) => watched.has(c.slug)).length
export const isFinished = (path: Path, watched: Ticks) => doneIn(path, watched) === path.courses.length

export interface NextCourse {
  path: Path
  course: Course
  number: number
}

/** The next course of the path you're on, else of a path you started, else of the first path. */
export function nextCourse(list: BrilliantList, { watched, last }: BrilliantState): NextCourse | null {
  const on = list.paths.filter((p) => p.id === last)
  const started = list.paths.filter((p) => doneIn(p, watched) > 0)
  for (const path of [...on, ...started, ...list.paths]) {
    const index = path.courses.findIndex((c) => !watched.has(c.slug))
    if (index >= 0) return { path, course: path.courses[index], number: index + 1 }
  }
  return null
}

/** Where every path stands: started ones on top (yours first), then the rest of a subject, then the finished ones. */
export function sections(list: BrilliantList, { watched, last }: BrilliantState, subject: SubjectId) {
  const started = list.paths.filter((p) => doneIn(p, watched) > 0 && !isFinished(p, watched))
  return {
    now: [...started.filter((p) => p.id === last), ...started.filter((p) => p.id !== last)],
    more: list.paths.filter((p) => !doneIn(p, watched) && p.subject === subject),
    finished: list.paths.filter((p) => isFinished(p, watched)),
  }
}

export function setTick(state: BrilliantState, pathId: string, slug: string, on: boolean): BrilliantState {
  const watched = new Set(state.watched)
  if (on) watched.add(slug)
  else watched.delete(slug)
  return { watched, last: on ? pathId : state.last }
}

/** "6 courses", or "2 of 6 courses done" */
export function countText(path: Path, done: number): string {
  const n = path.courses.length
  return done ? `${done} of ${n} courses done` : `${n} courses`
}

/** On the home page card: "Python, Recursion in Python" */
export const summaryLine = ({ path, course }: NextCourse) => `${path.name}, ${course.name}`
