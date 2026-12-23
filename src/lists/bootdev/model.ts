// Boot.dev's Backend path (Python and Go): 24 stops in order, each with its chapters. No React in here.

export type StepKind = 'Course' | 'Guided Project' | 'Portfolio Project'

export interface RawPath {
  checked: string
  steps: { slug: string; kind: string; name: string; chapters: string[] }[]
}

/** One thing to tick: a chapter, or "My project is finished" for a project of your own. */
export interface Item {
  /** "learn-git/setup": in words, so a new chapter on Boot.dev never moves the ticks you have */
  id: string
  name: string
}

export interface Step {
  id: string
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
  byId: Record<string, { step: Step; index: number }>
  total: number
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export function buildPath(raw: RawPath): BootdevPath {
  const steps = raw.steps.map((s, i): Step => {
    const own = s.chapters.length === 0
    return {
      id: s.slug,
      number: i + 1,
      kind: s.kind as StepKind,
      name: s.name,
      url: `https://www.boot.dev/courses/${s.slug}`,
      own,
      items: own
        ? [{ id: `${s.slug}/done`, name: 'My project is finished' }]
        : s.chapters.map((name) => ({ id: `${s.slug}/${slug(name)}`, name })),
    }
  })
  const byId = Object.fromEntries(steps.flatMap((step) => step.items.map((item, index) => [item.id, { step, index }])))
  return { checked: raw.checked, steps, byId, total: steps.reduce((sum, s) => sum + s.items.length, 0) }
}

type Ticks = ReadonlySet<string>

export const doneIn = (step: Step, watched: Ticks) => step.items.filter((i) => watched.has(i.id)).length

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

/** On the home page card: "Learn Git, chapter 5: Branching" */
export const summaryLine = ({ step, item, number }: NextItem) =>
  step.own ? step.name : `${step.name}, chapter ${number}: ${item.name}`

/** The stops around where you are, for the home page card: how full each gem is, and which one is yours. */
export function stopsAround(path: BootdevPath, watched: Ticks, size = 7): { fills: number[]; at: number } {
  const next = nextItem(path, watched)
  const here = next ? next.step.number - 1 : path.steps.length - 1
  const from = Math.max(0, Math.min(here - (size >> 1), path.steps.length - size))
  const fills = path.steps.slice(from, from + size).map((s) => doneIn(s, watched) / s.items.length)
  return { fills, at: next ? here - from : -1 }
}
