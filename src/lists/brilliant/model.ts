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

/** The paths you started and didn't finish: the one you're on comes first. */
export function startedPaths(list: BrilliantList, { watched, last }: BrilliantState): Path[] {
  const started = list.paths.filter((p) => doneIn(p, watched) > 0 && !isFinished(p, watched))
  return [...started.filter((p) => p.id === last), ...started.filter((p) => p.id !== last)]
}

export interface SubjectCount {
  id: SubjectId
  name: string
  done: number
  total: number
}

/** The courses that belong to more than one subject. */
export function sharedCourses(list: BrilliantList): string[] {
  const subjects = new Map<string, Set<SubjectId>>()
  for (const p of list.paths)
    for (const c of p.courses) subjects.set(c.name, (subjects.get(c.name) ?? new Set<SubjectId>()).add(p.subject))
  return [...subjects].filter(([, ids]) => ids.size > 1).map(([name]) => name)
}

/** How far you are in each subject. A course in two paths of one subject counts once there. */
export const subjectCounts = (list: BrilliantList, watched: Ticks): SubjectCount[] =>
  SUBJECTS.map((s) => {
    const slugs = new Set(list.paths.filter((p) => p.subject === s.id).flatMap((p) => p.courses.map((c) => c.slug)))
    return { ...s, done: [...slugs].filter((c) => watched.has(c)).length, total: slugs.size }
  })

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
