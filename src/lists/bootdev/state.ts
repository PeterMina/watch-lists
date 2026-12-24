// Your ticks in the Boot.dev Log, as kept in this browser and as saved to a file.

import { mergeFields, mergeSetting } from '../../sync/merge'
import { readStored } from '../../shared/storage'
import { makeTicksFile, readTicksFile } from '../../shared/ticksFile'
import raw from './data/bootdev-2026-12-24.json'
import {
  buildPaths,
  isPathId,
  markChapter,
  nextItem,
  pathDone,
  summaryLine,
  type Item,
  type Marks,
  type PathId,
} from './model'

export const bootdevPaths = buildPaths(raw)
/** The first path is the one you're on until you choose another. */
export const bootdevPath = bootdevPaths[0]
export const pathOf = (id: PathId) => bootdevPaths.find((p) => p.id === id)!
/** The day the courses were read from Boot.dev */
export const checked = raw.checked

export const STORAGE_KEY = 'bootdev-log-v1'

export interface BootdevState extends Marks {
  path: PathId
}

export const emptyState: BootdevState = { watched: new Set(), lessons: new Set(), path: bootdevPath.id }

/** The chapter or project with this id */
export const itemOf = (id: string) => {
  const { step, index } = bootdevPath.byId[id]
  return step.items[index]
}
/** The chapter each lesson is in */
const chapterOf = new Map<string, Item>(
  Object.values(bootdevPath.byId).flatMap(({ step, index }) =>
    step.items[index].lessons.map((l) => [l.id, step.items[index]] as const),
  ),
)
const isChapter = (id: unknown): id is string => typeof id === 'string' && Object.hasOwn(bootdevPath.byId, id)
const isLesson = (id: unknown): id is string => typeof id === 'string' && chapterOf.has(id)
const isKnown = (id: unknown): id is string => isChapter(id) || isLesson(id)

/** Chapters and lessons stand in one list. A chapter with every lesson done gets its own tick instead of theirs. */
function sortOut(ids: readonly unknown[]): Marks {
  const watched = new Set(ids.filter(isChapter))
  let marks: Marks = {
    watched,
    lessons: new Set(ids.filter(isLesson).filter((l) => !watched.has(chapterOf.get(l)!.id))),
  }
  for (const item of new Set([...marks.lessons].map((l) => chapterOf.get(l)!)))
    if (item.lessons.every((l) => marks.lessons.has(l.id))) marks = markChapter(marks, item, true)
  return marks
}

/** Turns whatever is stored into a good state: unknown ids are dropped. */
export function parseState(stored: unknown): BootdevState {
  const { watched, path } = (stored ?? {}) as Record<string, unknown>
  return { ...sortOut(Array.isArray(watched) ? watched : []), path: isPathId(path) ? path : emptyState.path }
}

const idsOf = ({ watched, lessons }: Marks) => [...watched, ...lessons]
export interface BootdevStored {
  watched: string[]
  /** '' in what an older version of this page saved: it knew one path */
  path: PathId | ''
}
export const serializeState = (s: BootdevState): BootdevStored => ({ watched: idsOf(s), path: s.path })

/** For sync: a good copy that still says when an older version of the page wrote it. */
export function cleanStored(stored: unknown): BootdevStored {
  const path = (stored as { path?: unknown } | null)?.path
  return { ...serializeState(parseState(stored)), path: isPathId(path) ? path : '' }
}

/** The path you chose last. Before the two copies agreed on one, the path everybody starts on is not a choice. */
function mergePath(base: BootdevStored['path'] | undefined, here: BootdevStored['path'], there: BootdevStored['path']) {
  if (base) return mergeSetting({ value: base }, here, there)
  return [there, here].find((p) => p && p !== emptyState.path) ?? (there || here)
}

/** A finished chapter as its lessons: one device may untick a lesson in it while another unticks the next. */
const inLessons = ({ watched, path }: BootdevStored): BootdevStored => ({
  path,
  watched: watched.flatMap((id) => {
    const lessons = isChapter(id) ? itemOf(id).lessons : []
    return lessons.length ? lessons.map((l) => l.id) : [id]
  }),
})

/** Everything done, lesson by lesson: opening up a finished chapter to untick one lesson adds nothing new. */
export const doneIds = (stored: unknown) => inLessons(cleanStored(stored)).watched

const first = new Set(bootdevPath.steps.flatMap((s) => s.items.map((i) => i.id)))
/**
 * Two copies made into one. A tab that was left open on the older page knows only the chapters of the first path,
 * and saves without the rest. What it doesn't know it didn't untick, so that comes from the copy agreed on before.
 * (Not when both tabs share one browser and that copy is already the older one: such a tab is best closed.)
 */
export function mergeStored(base: BootdevStored | undefined, here: BootdevStored, there: BootdevStored): BootdevStored {
  const whole = (side: BootdevStored): BootdevStored =>
    base?.path && !side.path
      ? { watched: [...new Set([...side.watched, ...base.watched.filter((id) => !first.has(id))])], path: base.path }
      : side
  const merged = mergeFields(base && inLessons(base), inLessons(whole(here)), inLessons(whole(there)), ['watched'], {
    path: mergePath,
  })
  return { ...merged, watched: idsOf(sortOut(merged.watched)) }
}

export const ticksFileOf = (s: BootdevState, today?: string) =>
  makeTicksFile('Boot.dev Log', 'bootdev-log-ticks', idsOf(s), { path: s.path }, today)

/** Reads a ticks file into a new state. It changes nothing itself. A file without a path leaves you on yours. */
export function readFile(fileName: string, text: string, onPath: PathId = emptyState.path) {
  const r = readTicksFile(fileName, text, isKnown, (data) => ({ path: data.path ?? onPath }))
  return r.ok ? { ...r, count: r.ids.length, state: parseState({ watched: r.ids, path: r.switches.path }) } : r
}

/** For the home page card: the path you're on, what's next, and how far you are. */
export function bootdevSummary({ watched, path: id }: BootdevState) {
  const path = pathOf(id)
  const next = nextItem(path, watched)
  return {
    title: path.title,
    next: next && summaryLine(next),
    done: pathDone(path, watched),
    total: path.total,
  }
}

export const readBootdevState = () => parseState(readStored(STORAGE_KEY))
