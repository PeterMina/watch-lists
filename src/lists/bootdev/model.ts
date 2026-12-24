// Boot.dev's Backend path (Python and Go): 24 stops in order, each with its chapters, and 20 more courses
// that aren't on the path. No React in here.

export type StepKind = 'Course' | 'Guided Project' | 'Portfolio Project'

interface RawStep {
  slug: string
  kind: string
  name: string
  chapters: string[]
}
export interface RawPath {
  checked: string
  steps: RawStep[]
}
export interface RawMore {
  groups: { id: string; name: string; courses: RawStep[] }[]
}

/** One thing to tick: a chapter, or "My project is finished" for a project of your own. */
export interface Item {
  /** "learn-git/setup": in words, so a new chapter on Boot.dev never moves the ticks you have */
  id: string
  name: string
}

export interface Step {
  id: string
  /** Its place on the path, or 0 for a course that isn't on it */
  number: number
  kind: StepKind
  name: string
  url: string
  /** A project of your own: it has no chapters */
  own: boolean
  items: Item[]
}

export interface BootdevPath {
  checked: string
  steps: Step[]
  /** Courses next to the path, for when you like: Next up and the count of the path leave them out. */
  more: { id: string; name: string; steps: Step[] }[]
  /** Everything you can tick, on the path or not */
  byId: Record<string, { step: Step; index: number }>
  /** Ticks on the path */
  total: number
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

function buildStep(s: RawStep, number: number): Step {
  const own = s.chapters.length === 0
  return {
    id: s.slug,
    number,
    kind: s.kind as StepKind,
    name: s.name,
    url: `https://www.boot.dev/courses/${s.slug}`,
    own,
    items: own
      ? [{ id: `${s.slug}/done`, name: 'My project is finished' }]
      : s.chapters.map((name) => ({ id: `${s.slug}/${slug(name)}`, name })),
  }
}

export function buildPath(raw: RawPath, extra: RawMore = { groups: [] }): BootdevPath {
  const steps = raw.steps.map((s, i) => buildStep(s, i + 1))
  const more = extra.groups.map(({ id, name, courses }) => ({ id, name, steps: courses.map((s) => buildStep(s, 0)) }))
  const all = [...steps, ...more.flatMap((g) => g.steps)]
  const byId = Object.fromEntries(all.flatMap((step) => step.items.map((item, index) => [item.id, { step, index }])))
  return { checked: raw.checked, steps, more, byId, total: steps.reduce((sum, s) => sum + s.items.length, 0) }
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

/** The path in three parts, each with its own wall. They are mine: Boot.dev has one long list. */
export const STAGES = [
  { id: 'python', name: 'Python and the basics', from: 1, to: 11 },
  { id: 'go', name: 'Go, data and servers', from: 12, to: 18 },
  { id: 'job', name: 'Ready for the job', from: 19, to: 24 },
] as const
export type StageId = (typeof STAGES)[number]['id']

export const stepsOf = (path: BootdevPath, { from, to }: { from: number; to: number }) => path.steps.slice(from - 1, to)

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
