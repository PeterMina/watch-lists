// Everything on Boot.dev: 53 courses and projects with their chapters and lessons, and the four learning paths
// that put some of them in order. You follow one path, and the other courses stand under it. No React in here.

export type StepKind = 'Course' | 'Guided Project' | 'Portfolio Project'

export interface Lesson {
  /** "learn-git/branching/default-branch" */
  id: string
  name: string
}

/** One thing to tick: a chapter, or a whole project of your own. */
export interface Item {
  /** "learn-git/branching" */
  id: string
  name: string
  /** None in a project of your own */
  lessons: Lesson[]
}

export interface Step {
  id: string
  /** Its place on the path, or 0 for a course that isn't on it */
  number: number
  kind: StepKind
  name: string
  url: string
  /** A project you make up yourself: no chapters, only "finished". */
  own: boolean
  items: Item[]
}

interface RawCourse {
  slug: string
  kind: string
  name: string
  /** The shorter name Boot.dev uses on its paths */
  onPath?: string
  /** Each chapter: its name, and the names of its lessons */
  chapters: (string | string[])[][]
}
export interface RawCatalog {
  checked: string
  paths: { id: string; url: string; steps: string[] }[]
  topics: { id: string; name: string; courses: RawCourse[] }[]
}

/** The parts of each path, up to which stop. They are mine: Boot.dev has one long list. Each has a wall and an icon. */
const PATHS = {
  go: {
    name: 'Backend with Go',
    title: 'the Backend path with Python and Go',
    icon: 'go',
    parts: [
      ['python', 'Python and the basics', 11],
      ['go', 'Go, data and servers', 18],
      ['job', 'Ready for the job', 24],
    ],
  },
  typescript: {
    name: 'Backend with TypeScript',
    title: 'the Backend path with Python and TypeScript',
    icon: 'script',
    parts: [
      ['python', 'Python and the basics', 11],
      ['script', 'TypeScript, data and servers', 19],
      ['job', 'Ready for the job', 25],
    ],
  },
  devops: {
    name: 'DevOps',
    title: 'the DevOps path with Python and Go',
    icon: 'cloud',
    parts: [
      ['python', 'Python and the basics', 7],
      ['go', 'Go, data and servers', 11],
      ['cloud', 'The cloud, and the job', 20],
    ],
  },
  data: {
    name: 'Data Analyst',
    title: 'the Data Analyst path with Python',
    icon: 'bars',
    parts: [
      ['python', 'Python and the basics', 8],
      ['bars', 'Working with data', 14],
      ['job', 'Ready for the job', 17],
    ],
  },
} as const
export type PathId = keyof typeof PATHS
export const isPathId = (id: unknown): id is PathId => typeof id === 'string' && Object.hasOwn(PATHS, id)

const WALLS = ['python', 'go', 'job'] as const
export interface Stage {
  /** Which wall it hangs on */
  id: (typeof WALLS)[number]
  icon: 'python' | 'go' | 'script' | 'cloud' | 'bars' | 'job'
  name: string
  from: number
  to: number
}

export interface BootdevPath {
  id: PathId
  /** "Backend with Go" */
  name: string
  /** "the Backend path with Python and Go" */
  title: string
  icon: Stage['icon']
  url: string
  steps: Step[]
  stages: Stage[]
  /** Every other course, by topic: Next up and the count of the path leave them out. */
  more: { id: string; name: string; steps: Step[] }[]
  /** Every chapter and project, on the path or not */
  byId: Record<string, { step: Step; index: number }>
  /** Ticks on the path */
  total: number
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

function buildLessons(chapter: string, names: string[]): Lesson[] {
  const used = new Map<string, number>()
  return names.map((name) => {
    // some lessons in a chapter have the same name: the second one gets a 2
    const n = (used.get(slug(name)) ?? 0) + 1
    used.set(slug(name), n)
    return { id: `${chapter}/${slug(name)}${n > 1 ? `-${n}` : ''}`, name }
  })
}

const buildItems = ({ slug: course, chapters }: RawCourse): Item[] =>
  chapters.length
    ? (chapters as [string, string[]][]).map(([name, lessons]) => {
        const id = `${course}/${slug(name)}`
        return { id, name, lessons: buildLessons(id, lessons) }
      })
    : [{ id: `${course}/done`, name: 'My project is finished', lessons: [] }]

export function buildPaths(raw: RawCatalog): BootdevPath[] {
  const built = new Map(raw.topics.flatMap((t) => t.courses.map((c) => [c.slug, { raw: c, items: buildItems(c) }])))
  const stepOf = (id: string, number: number): Step => {
    const { raw: c, items } = built.get(id)!
    return {
      id,
      number,
      kind: c.kind as StepKind,
      name: (number && c.onPath) || c.name,
      url: `https://www.boot.dev/courses/${id}`,
      own: c.chapters.length === 0,
      items,
    }
  }
  return raw.paths.map(({ id, url, steps: ids }) => {
    const { name, title, icon, parts } = PATHS[id as PathId]
    const steps = ids.map((s, i) => stepOf(s, i + 1))
    const more = raw.topics
      .map((t) => ({
        id: t.id,
        name: t.name,
        steps: t.courses.filter((c) => !ids.includes(c.slug)).map((c) => stepOf(c.slug, 0)),
      }))
      .filter((t) => t.steps.length > 0)
    const all = [...steps, ...more.flatMap((t) => t.steps)]
    return {
      id: id as PathId,
      name,
      title,
      icon,
      url,
      steps,
      stages: parts.map(([picture, part, to], i) => ({
        id: WALLS[i],
        icon: picture,
        name: part,
        from: i ? parts[i - 1][2] + 1 : 1,
        to,
      })),
      more,
      byId: Object.fromEntries(all.flatMap((step) => step.items.map((item, index) => [item.id, { step, index }]))),
      total: steps.reduce((sum, s) => sum + s.items.length, 0),
    }
  })
}

type Ticks = ReadonlySet<string>

export const doneIn = (step: Step, watched: Ticks) => step.items.filter((i) => watched.has(i.id)).length

/** Ticks on the path itself: the other courses don't count here. */
export const pathDone = (path: BootdevPath, watched: Ticks) =>
  path.steps.reduce((sum, step) => sum + doneIn(step, watched), 0)

export interface NextItem {
  step: Step
  item: Item
  /** "chapter 5" is number 5 */
  number: number
}

/** The first thing on the path you haven't ticked, or null when you finished it all. */
export function nextItem(path: BootdevPath, watched: Ticks): NextItem | null {
  for (const step of path.steps) {
    const index = step.items.findIndex((i) => !watched.has(i.id))
    if (index >= 0) return { step, item: step.items[index], number: index + 1 }
  }
  return null
}

export function setTick(watched: Ticks, id: string, on: boolean): Set<string> {
  const next = new Set(watched)
  if (on) next.add(id)
  else next.delete(id)
  return next
}

/** Your ticks. A chapter with all its lessons done has one tick of its own, and its lessons are not kept apart. */
export interface Marks {
  watched: Ticks
  /** Lessons done in chapters that aren't finished yet */
  lessons: Ticks
}

/** Ticks or unticks a whole chapter, and all the lessons in it. */
export function markChapter({ watched, lessons }: Marks, item: Item, on: boolean): Marks {
  const inside = new Set(item.lessons.map((l) => l.id))
  return { watched: setTick(watched, item.id, on), lessons: new Set([...lessons].filter((id) => !inside.has(id))) }
}

/** Ticks or unticks one lesson. The last one finishes the chapter; an untick in a finished chapter opens it again. */
export function markLesson(marks: Marks, item: Item, id: string, on: boolean): Marks {
  const before = marks.watched.has(item.id) ? item.lessons.map((l) => l.id) : [...marks.lessons]
  const some = setTick(new Set(before), id, on)
  if (item.lessons.every((l) => some.has(l.id))) return markChapter(marks, item, true)
  const open = markChapter(marks, item, false)
  return {
    watched: open.watched,
    lessons: new Set([...open.lessons, ...item.lessons.map((l) => l.id).filter((l) => some.has(l))]),
  }
}

/** "Course" or "Project": what the button enters */
export const shortKind = (step: Step) => (step.kind === 'Course' ? 'Course' : 'Project')

/** "4 of 11 chapters", or "Finished" / "Your own project" */
export function countText(step: Step, done: number): string {
  if (step.own) return done ? 'Finished' : 'Your own project'
  return `${done} of ${step.items.length} chapters`
}

/** Under "Next up: Learn Git": "Chapter 5 of 11: Branching" */
export const nextLine = ({ step, item, number }: NextItem) =>
  step.own ? 'Make something of your own' : `Chapter ${number} of ${step.items.length}: ${item.name}`

export const isFinished = (step: Step, watched: Ticks) => doneIn(step, watched) === step.items.length

/** "16 courses and 8 projects" */
export function sizeOf({ steps }: BootdevPath) {
  const courses = steps.filter((s) => s.kind === 'Course').length
  return `${courses} courses and ${steps.length - courses} projects`
}

export const stepsOf = (path: BootdevPath, { from, to }: { from: number; to: number }) => path.steps.slice(from - 1, to)

/** How many lessons of a chapter are done: all of them once the chapter has its tick. */
export const lessonsDone = (item: Item, { watched, lessons }: Marks) =>
  watched.has(item.id) ? item.lessons.length : item.lessons.filter((l) => lessons.has(l.id)).length

/** The first lesson of a chapter you haven't ticked */
export function nextLesson(item: Item, lessons: Ticks) {
  const index = item.lessons.findIndex((l) => !lessons.has(l.id))
  return index < 0 ? null : { lesson: item.lessons[index], number: index + 1 }
}

/** What you ask the mentor, what he does, and what he says. It follows your ticks. */
export function talk(path: BootdevPath, watched: Ticks): { you: string; does: string; says: string } {
  const next = nextItem(path, watched)
  if (!next)
    return {
      you: 'I finished the whole path.',
      does: 'Closes the big book and smiles',
      says: `Every one of the ${path.steps.length} stops is done. Now go and build something.`,
    }
  const { step, item, number } = next
  const before = path.steps[step.number - 2]
  const you =
    number > 1
      ? `I finished chapter ${number - 1} of ${step.name}. What's next?`
      : before
        ? `I finished ${before.name}. What's next?`
        : pathDone(path, watched)
          ? 'What should I do next?'
          : "I'm new here. Where do I start?"
  if (step.own)
    return {
      you,
      does: 'Puts a hammer on the table',
      says: `${step.name}. No chapters this time: make something of your own, and tell me when it's finished.`,
    }
  const left = step.items.length - number
  const after =
    left === 0
      ? "It's the last one here."
      : `After that, ${left} more ${left === 1 ? 'chapter' : 'chapters'} in this ${step.kind === 'Course' ? 'course' : 'project'}.`
  return {
    you,
    does: number === 1 ? 'Opens a new book' : 'Turns the page',
    says: `${number === 1 ? `${step.name}, chapter 1` : `Chapter ${number}`}: ${item.name}. ${after}`,
  }
}

/** On the home page card: "Learn Git, chapter 5: Branching" */
export const summaryLine = ({ step, item, number }: NextItem) =>
  step.own ? step.name : `${step.name}, chapter ${number}: ${item.name}`
