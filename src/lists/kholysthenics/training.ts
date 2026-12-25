// My training log: every session I did, skipped or planned. It keeps the shape my first app gave it, so a file
// goes in and comes out exactly the same, also with parts this site never looks at.

import { joinAnd, plural } from '../../shared/format'
import { canonical } from '../../sync/merge'

export const TYPES = ['Pull', 'Push', 'Legs', 'Supersets'] as const
export type SessionType = (typeof TYPES)[number]
export const STATUSES = ['planned', 'done', 'skipped'] as const
export type Status = (typeof STATUSES)[number]
/** The days I wrote by hand, before the app */
export const ARCHIVE = 'archive'

export interface SetDone {
  reps: number
  kg: number
}

export interface TrainingLift {
  key: string
  name: string
  /** The weight that's planned, on top of my own */
  load: number
  sets: number
  repMin: number
  repMax: number
  /** None: I'm still finding the weight */
  best: number | null
  increment?: number
  /** The bigger step, under my best */
  incrementFast?: number
  maxLoad?: number
  /** Only more reps, never more weight */
  progress?: 'reps'
  perLeg?: boolean
  bodyweight?: boolean
  cue?: string
}

/** What logging a day changed in another one. Taking the day back needs it. */
export interface Applied {
  id: string
  key: string
  field: 'load' | 'best'
  from: number | null
  to: number
}

export interface TrainingSession {
  _id: string
  day: number
  type: SessionType
  week: number
  /** My place in line. Blocks go on counting. */
  order: number
  block: string
  status: Status
  loggedAt: string | null
  skippedAt?: string | null
  skipReason?: string
  skill?: { name: string; target: string }
  lifts: TrainingLift[]
  work: { slot: string; text: string }[]
  log: { lifts?: Record<string, SetDone[]>; done?: Record<string, boolean>; notes?: string }
  applied?: Applied[]
  notesText?: string
}

export interface Training {
  sessions: TrainingSession[]
}

type Loose = Record<string, unknown>
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v)
const isText = (v: unknown) => typeof v === 'string'
const isName = (v: unknown) => isText(v) && v !== ''
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isCount = (v: unknown) => isNumber(v) && v >= 0
const isStep = (v: unknown) => isNumber(v) && v > 0
export const isDay = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
const isYesNo = (v: unknown) => typeof v === 'boolean'
type Check = (v: unknown) => boolean
const maybe =
  (check: Check): Check =>
  (v) =>
    v === undefined || check(v)
const all =
  (check: Check): Check =>
  (v) =>
    Array.isArray(v) && v.every(check)
const each =
  (check: Check): Check =>
  (v) =>
    isObject(v) && Object.values(v).every(check)
const fits =
  (fields: Record<string, Check>): Check =>
  (v) =>
    isObject(v) && Object.entries(fields).every(([k, check]) => check(v[k]))

const isLift = fits({
  key: isName,
  name: isName,
  load: isCount,
  sets: (v) => Number.isInteger(v) && isStep(v),
  repMin: (v) => Number.isInteger(v) && isCount(v),
  repMax: (v) => Number.isInteger(v) && isStep(v),
  best: (v) => v === null || isNumber(v),
  increment: maybe(isStep),
  incrementFast: maybe(isStep),
  maxLoad: maybe(isStep),
  progress: maybe((v) => v === 'reps'),
  perLeg: maybe(isYesNo),
  bodyweight: maybe(isYesNo),
  cue: maybe(isText),
})

const FIELDS: Record<string, Check> = {
  _id: isName,
  day: Number.isInteger,
  type: (v) => TYPES.some((t) => t === v),
  week: Number.isInteger,
  order: isNumber,
  block: isName,
  status: (v) => STATUSES.some((s) => s === v),
  loggedAt: (v) => v === null || isDay(v),
  skippedAt: maybe((v) => v === null || isDay(v)),
  skipReason: maybe(isText),
  skill: maybe(fits({ name: isText, target: isText })),
  lifts: all(isLift),
  work: all(fits({ slot: isText, text: isText })),
  log: fits({
    lifts: maybe(each(all(fits({ reps: isCount, kg: isCount })))),
    done: maybe(each(isYesNo)),
    notes: maybe(isText),
  }),
  applied: maybe(
    all(
      fits({
        id: isText,
        key: isText,
        field: (v) => v === 'load' || v === 'best',
        from: (v) => v === null || isNumber(v),
        to: isNumber,
      }),
    ),
  ),
  notesText: maybe(isText),
}

/** The part of a session that isn't right, or null when it's all good. */
export function problemIn(s: unknown): string | null {
  if (!isObject(s)) return 'all of it'
  const wrong = Object.keys(FIELDS).find((k) => !FIELDS[k](s[k]))
  // done, but nobody knows when
  return wrong ?? (s.status === 'done' && !s.loggedAt ? 'loggedAt' : null)
}

/** What's stored, without the sessions that are broken. The good ones stay exactly as they are. */
export function parseTraining(stored: unknown): Training {
  const list = isObject(stored) && Array.isArray(stored.sessions) ? stored.sessions : []
  return { sessions: list.filter((s): s is TrainingSession => problemIn(s) === null) }
}

/** My block days in line, the archive left out. */
export const inLine = (sessions: readonly TrainingSession[]) =>
  sessions.filter((s) => s.block !== ARCHIVE).sort((a, b) => a.order - b.order)

const NOTHING = 'Nothing changed.'

/** The file my log is saved in: the same one the plans are made from. */
export const fileText = (sessions: readonly TrainingSession[]) => JSON.stringify(sessions, null, 1)

export type FileRead = { ok: true; sessions: TrainingSession[] } | { ok: false; problem: string }

/** One broken session and nothing comes in: half a plan is worse than none. */
export function readFile(text: string): FileRead {
  let list: unknown
  try {
    list = JSON.parse(text)
  } catch {
    // not JSON: the same as any other file that isn't mine
  }
  const no = (problem: string): FileRead => ({ ok: false, problem: `${problem} ${NOTHING}` })
  if (!Array.isArray(list)) return no('This file is not a training log.')
  if (!list.length) return no('This file has no sessions in it.')
  const ids = new Set<string>()
  for (const [i, s] of list.entries()) {
    const wrong = problemIn(s)
    if (wrong) return no(`Session ${i + 1} in this file has a problem with "${wrong}".`)
    const { _id } = s as TrainingSession
    if (ids.has(_id)) return no(`Session ${i + 1} in this file has the same _id as another one.`)
    ids.add(_id)
  }
  return { ok: true, sessions: list as TrainingSession[] }
}

const same = (a: TrainingSession, b: TrainingSession) => canonical(a) === canonical(b)
const count = (sessions: readonly TrainingSession[], status: Status) =>
  sessions.filter((s) => s.status === status).length

/** What loading a file would do. No sessions: nothing to load, and `message` says why. */
export interface LoadPlan {
  sessions: TrainingSession[] | null
  question?: string
  message?: string
}

/**
 * New sessions come in, and so do changes to days I still have to train. What I logged or skipped here stays.
 * When the file is from before my last session, its weights are old: then only the new sessions come in.
 */
export function planLoad(mine: readonly TrainingSession[], file: readonly TrainingSession[]): LoadPlan {
  if (!mine.length) {
    const parts = (['done', 'skipped', 'planned'] as const)
      .map((status) => [count(file, status), status] as const)
      .filter(([n]) => n)
      .map(([n, status]) => `${n} ${status}`)
    return {
      sessions: [...file],
      question: `This file has ${plural(file.length, 'session')}: ${joinAnd(parts)}. Load ${file.length === 1 ? 'it' : 'them'}?`,
    }
  }
  const have = new Set(mine.map((s) => s._id))
  const inFile = new Map(file.map((s) => [s._id, s]))
  const fresh = file.filter((s) => !have.has(s._id))
  const older = inLine(mine).find((s) => s.status !== 'planned' && inFile.get(s._id)?.status === 'planned')
  const changed = older
    ? []
    : mine.filter((s) => s.status === 'planned' && inFile.has(s._id) && !same(s, inFile.get(s._id)!))
  if (!fresh.length && !changed.length) return { sessions: null, message: `Nothing new in this file. ${NOTHING}` }

  const sessions = [...mine.map((s) => (changed.includes(s) ? inFile.get(s._id)! : s)), ...fresh]
  const line = inLine(sessions)
  const clash = line.findIndex((s, i) => i > 0 && s.order === line[i - 1].order)
  if (clash > 0) {
    const [a, b] = [line[clash - 1].day, line[clash].day]
    return { sessions: null, message: `Day ${a} and day ${b} have the same "order" in this file. ${NOTHING}` }
  }

  const days = fresh.map((s) => s.day)
  const [from, to] = [Math.min(...days), Math.max(...days)]
  const says = [
    fresh.length > 0 &&
      `has ${plural(fresh.length, 'new session')}, ${from === to ? `day ${from}` : `day ${from} to day ${to}`}`,
    changed.length > 0 &&
      `changes ${changed.length > 3 ? `${changed.length} days` : joinAnd(changed.map((s) => `day ${s.day}`))}`,
  ].filter((x): x is string => x !== false)
  const old = older
    ? ` It is from before I ${older.status === 'done' ? 'logged' : 'skipped'} day ${older.day}, so only ${fresh.length === 1 ? 'this one comes' : 'these come'} in.`
    : ''
  return {
    sessions,
    question: `This file ${says.join(', and ')}.${old} Load ${fresh.length > 1 ? 'them' : 'it'}?`,
  }
}

/** When both sides changed the same day: what I did beats what I skipped, and that beats a plan. */
const FURTHER: Record<Status, number> = { planned: 0, skipped: 1, done: 2 }

/**
 * Two copies made into one, day by day. The side that changed a day wins it. An empty copy never wins, and no
 * session ever goes away: nothing here takes one out.
 */
export function mergeTraining(base: Training | undefined, here: Training, there: Training): Training {
  if (!here.sessions.length) return there
  const byId = (t: Training | undefined) => new Map(t?.sessions.map((s) => [s._id, s]))
  const [agreed, mine, theirs] = [byId(base), byId(here), byId(there)]
  const pick = (t: TrainingSession) => {
    const h = mine.get(t._id)
    if (!h) return t
    const b = agreed.get(t._id)
    if (b && same(h, b)) return t
    if (b && same(t, b)) return h
    const ahead = FURTHER[h.status] - FURTHER[t.status]
    // even: this device, or the account the first time
    return ahead > 0 || (ahead === 0 && b) ? h : t
  }
  return { sessions: [...there.sessions.map(pick), ...here.sessions.filter((s) => !theirs.has(s._id))] }
}
