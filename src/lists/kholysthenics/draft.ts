// What I've tapped so far today. It stays on this device until the day is logged.

import { useStoredState } from '../../shared/storage'
import type { Entry } from './rules'
import { isDay, type SetDone, type TrainingSession } from './training'

export const DRAFT_KEY = 'kholysthenics-draft-v1'

export interface Draft {
  /** The session it's for */
  id: string
  /** The day I trained */
  date: string
  /** For each lift, every set: null until I tap its reps. */
  sets: Record<string, (SetDone | null)[]>
  /** The weight on the chain, for a lift where I changed it */
  kg: Record<string, number>
  /** Chalk marks for each task: how many sets are done */
  marks: Record<string, number>
  notes: string
  /** When my rest began */
  rest: number | null
}

/** Something to chalk: the skill, or one line of the work. */
export interface Task {
  /** "skill", or its place in the day's work */
  id: string
  slot: string
  text: string
  sub: string
  /** How many times */
  n: number
}

/** "Hold — tuck" -> "Hold, tuck" */
export const comma = (text: string) => text.replace(/ — /g, ', ')
/** "Weighted pull ups" -> "Pull ups" */
export const short = (name: string) => name.replace(/^Weighted /, '').replace(/^./, (c) => c.toUpperCase())
const times = (n: string | undefined) => Math.min(20, Math.max(1, Number(n ?? 1)))
const SETS = /\s*×\s*(\d+) sets/

export function tasksOf({ skill, work }: TrainingSession): Task[] {
  const lines = work.map(({ slot, text }, i) => {
    const n = times(text.match(SETS)?.[1])
    // "11×2 sets" are 11 reps, two times
    const said = text.replace(SETS, (_all, _n, at: number) => (/\d$/.test(text.slice(0, at)) ? ' reps' : ''))
    return {
      id: `${i}`,
      slot: slot === 'Access.' ? 'Accessories' : slot,
      text: comma(said),
      sub: n > 1 ? `${n} sets` : '',
      n,
    }
  })
  if (!skill?.name) return lines
  const { name, target } = skill
  const first = {
    id: 'skill',
    slot: '',
    text: comma(name),
    sub: target.replace(/^(\d+)\s*× /, '$1 times '),
    n: times(target.match(/^(\d+)\s*×/)?.[1]),
  }
  return [first, ...lines]
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const numbers = (v: unknown) =>
  Object.fromEntries(
    Object.entries(isObject(v) ? v : {}).filter(
      (e): e is [string, number] => Number.isFinite(e[1]) && Number(e[1]) >= 0,
    ),
  )
const isSet = (v: unknown) => v === null || (isObject(v) && Number.isFinite(v.reps) && Number.isFinite(v.kg))

export function parseDraft(stored: unknown): Draft | null {
  if (!isObject(stored)) return null
  const { id, date, sets, kg, marks, notes, rest } = stored
  if (typeof id !== 'string' || !isObject(sets)) return null
  if (!Object.values(sets).every((list) => Array.isArray(list) && list.every(isSet))) return null
  return {
    id,
    date: isDay(date) ? date : '',
    sets: sets as Draft['sets'],
    kg: numbers(kg),
    marks: numbers(marks),
    notes: typeof notes === 'string' ? notes : '',
    rest: typeof rest === 'number' ? rest : null,
  }
}

export const blankDraft = (s: TrainingSession, today: string): Draft => ({
  id: s._id,
  date: today,
  sets: Object.fromEntries(s.lifts.map((l) => [l.key, Array<null>(l.sets).fill(null)])),
  kg: {},
  marks: {},
  notes: '',
  rest: null,
})

/** The plan may have changed since I began: what I tapped stays, and there's room for what is new. */
export function fitDraft(draft: Draft, s: TrainingSession): Draft {
  const known = new Set(tasksOf(s).map((t) => t.id))
  return {
    ...draft,
    sets: Object.fromEntries(
      s.lifts.map(({ key, sets }) => [key, Array.from({ length: sets }, (_, i) => draft.sets[key]?.[i] ?? null)]),
    ),
    marks: Object.fromEntries(Object.entries(draft.marks).filter(([id]) => known.has(id))),
  }
}

export const hasBegun = (d: Draft) =>
  Object.values(d.sets).flat().some(Boolean) ||
  Object.values(d.marks).some(Boolean) ||
  Object.keys(d.kg).length > 0 ||
  d.notes.trim() !== ''

/** The draft as the log keeps it. */
export const entryOf = (d: Draft, s: TrainingSession): Entry => ({
  lifts: Object.fromEntries(Object.entries(d.sets).map(([key, sets]) => [key, sets.filter((x) => x !== null)])),
  done: Object.fromEntries(
    tasksOf(s)
      .filter((t) => t.id !== 'skill')
      .map((t) => [t.id, (d.marks[t.id] ?? 0) >= t.n]),
  ),
  notes: d.notes,
  date: d.date,
})

/**
 * The draft again, after a day is taken back. The log says what was done; `left` is the draft this device may
 * still have, which also knows an exercise I only did half of. `entry` is null for a skipped day.
 */
export function afterUndo(s: TrainingSession, entry: Entry | null, left: Draft | null, today: string): Draft {
  const mine = left?.id === s._id ? left : null
  if (!entry) return mine ? fitDraft(mine, s) : blankDraft(s, today)
  const marks: Draft['marks'] = {}
  for (const { id, n } of tasksOf(s)) {
    const had = mine?.marks[id] ?? 0
    const now = id === 'skill' ? had : entry.done[id] ? n : Math.min(had, n - 1)
    if (now) marks[id] = now
  }
  const kg: Draft['kg'] = {}
  for (const { key, load } of s.lifts) {
    const last = entry.lifts[key]?.at(-1)?.kg
    if (last !== undefined && last !== load) kg[key] = last
  }
  return fitDraft({ ...blankDraft(s, today), sets: entry.lifts, kg, marks, notes: entry.notes, date: entry.date }, s)
}

/** What I do after this rest, or null when that's everything. */
export function nextUp(d: Draft, s: TrainingSession): string | null {
  const tasks = tasksOf(s)
  const skill = tasks.find((t) => t.id === 'skill')
  const lifting = Object.values(d.sets).flat().some(Boolean)
  if (skill && !lifting && (d.marks.skill ?? 0) < skill.n)
    return `${skill.text}, ${(d.marks.skill ?? 0) + 1} of ${skill.n}`
  for (const { key, name, load, bodyweight } of s.lifts) {
    const i = d.sets[key].indexOf(null)
    if (i >= 0) return `${short(name)}, set ${i + 1}${bodyweight ? '' : ` at +${d.kg[key] ?? load} kg`}`
  }
  const task = tasks.find((t) => t.id !== 'skill' && (d.marks[t.id] ?? 0) < t.n)
  if (!task) return null
  return task.n > 1 ? `${task.text}, set ${(d.marks[task.id] ?? 0) + 1}` : task.text
}

const asIs = (d: Draft | null) => d
/** The draft on this device, whichever session it's for */
export const useDraft = () => useStoredState(DRAFT_KEY, parseDraft, asIs)
