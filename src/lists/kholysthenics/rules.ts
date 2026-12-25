// The rules I train by, the same ones my first app had: when a weight goes up, stays or comes down, what
// logging a day changes in the days after it, and how to take that back.

import { isoDay } from '../../shared/format'
import { inLine, isDay, type Applied, type SetDone, type TrainingLift, type TrainingSession } from './training'

const STEP = 2.5
const FAST_STEP = 5

export type Verdict =
  | { state: 'pending' }
  /** `under`: still under my best, so the step is the big one */
  | { state: 'up'; kg: number; step: number; next: number; under: boolean }
  /** `capped`: this lift can't get more weight */
  | { state: 'hold' | 'miss' | 'cap'; kg: number; next: null; capped: boolean }
  | { state: 'drop'; kg: number; next: number }

/** What these sets earned. `before`: the sets of the last time I did this lift. */
export function evaluate(
  lift: TrainingLift,
  sets: readonly (SetDone | null | undefined)[],
  before: readonly SetDone[] | null,
): Verdict {
  const { repMin, repMax, best, increment = STEP, incrementFast = FAST_STEP, maxLoad = Infinity } = lift
  const did = sets.slice(0, lift.sets).filter((s) => s != null)
  if (did.length < lift.sets) return { state: 'pending' }
  // the lightest set counts
  const kg = lift.bodyweight ? 0 : Math.min(...did.map((s) => s.kg))
  const capped = Boolean(lift.bodyweight) || lift.progress === 'reps' || kg >= maxLoad
  const missed = (s: SetDone) => s.reps < repMin

  if (did.every((s) => s.reps >= repMax)) {
    if (capped) return { state: 'cap', kg, next: null, capped }
    const under = best !== null && kg < best
    const next = Math.min(maxLoad, kg + (under ? incrementFast : increment))
    return { state: 'up', kg, step: next - kg, next, under }
  }
  if (!did.some(missed)) return { state: 'hold', kg, next: null, capped }
  if (before?.some(missed) && !capped) return { state: 'drop', kg, next: Math.max(0, kg - increment) }
  return { state: 'miss', kg, next: null, capped }
}

/** The sets of the last time I did this lift, before this place in line. */
export function lastSets(sessions: readonly TrainingSession[], key: string, order: number): SetDone[] | null {
  const did = inLine(sessions).filter((s) => s.status === 'done' && s.order < order && s.log.lifts?.[key])
  return did.at(-1)?.log.lifts?.[key] ?? null
}

/** What I put in on the page for one day */
export interface Entry {
  lifts: Record<string, SetDone[]>
  /** By the place of the exercise in the day's work: "0", "1"… */
  done: Record<string, boolean>
  notes: string
  /** The day I trained */
  date: string
}

export type Change = { ok: true; sessions: TrainingSession[] } | { ok: false; problem: string }
const no = (problem: string): Change => ({ ok: false, problem })

/** Changes copies of sessions, never the ones it was given, and leaves the rest alone. */
function editor(sessions: readonly TrainingSession[]) {
  const edited = new Map<string, TrainingSession>()
  return {
    edit(id: string): TrainingSession | undefined {
      const found = edited.get(id) ?? structuredClone(sessions.find((s) => s._id === id))
      if (found) edited.set(id, found)
      return found
    },
    result: () => sessions.map((s) => edited.get(s._id) ?? s),
  }
}

const liftOf = (s: TrainingSession | undefined, key: string) => s?.lifts.find((l) => l.key === key)

/** Why a day can't be logged or skipped, or the day itself. */
function stillPlanned(sessions: readonly TrainingSession[], id: string) {
  const s = sessions.find((x) => x._id === id)
  if (!s) return "This day isn't in my log any more."
  if (s.status === 'done') return `Day ${s.day} is already logged.`
  if (s.status === 'skipped') return `Day ${s.day} was skipped.`
  return s
}

/** Logs a day, and gives the days after it their new weights. */
export function logDay(sessions: readonly TrainingSession[], id: string, entry: Entry, today = isoDay()): Change {
  const s = stillPlanned(sessions, id)
  if (typeof s === 'string') return no(s)
  if (!isDay(entry.date)) return no('Pick the day I trained.')
  if (entry.date > today) return no("The day I trained hasn't come yet.")

  const { edit, result } = editor(sessions)
  const applied: Applied[] = []
  const change = (other: TrainingSession, key: string, field: Applied['field'], to: number) => {
    const lift = liftOf(edit(other._id), key)!
    applied.push({ id: other._id, key, field, from: lift[field], to })
    lift[field] = to
  }

  const lifts: Entry['lifts'] = {}
  for (const lift of s.lifts) {
    const { key } = lift
    const sets = (entry.lifts[key] ?? []).slice(0, lift.sets)
    const verdict = evaluate(lift, sets, lastSets(sessions, key, s.order))
    if (verdict.state === 'pending') return no(`Tap the reps for every set of ${lift.name.toLowerCase()} first.`)
    lifts[key] = sets.map(({ reps, kg }) => ({ reps, kg: lift.bodyweight ? 0 : kg }))

    const others = inLine(sessions).filter((x) => liftOf(x, key))
    const { kg, next } = verdict
    if (next !== null)
      for (const x of others)
        if (x.status === 'planned' && x.order > s.order && liftOf(x, key)!.load !== next) change(x, key, 'load', next)
    if (lift.best !== null && kg > lift.best) for (const x of others) change(x, key, 'best', kg)
  }

  const mine = edit(id)!
  mine.status = 'done'
  mine.loggedAt = entry.date
  mine.log = { lifts, done: entry.done, notes: entry.notes }
  mine.applied = applied
  return { ok: true, sessions: result() }
}

/** Skips a day: ill, travelling. No weight moves, and the days after it don't wait. */
export function skipDay(sessions: readonly TrainingSession[], id: string, reason: string, today = isoDay()): Change {
  const s = stillPlanned(sessions, id)
  if (typeof s === 'string') return no(s)
  const why = reason.trim()
  if (!why) return no('Write why first, so the gap makes sense later.')
  const { edit, result } = editor(sessions)
  Object.assign(edit(id)!, { status: 'skipped', skippedAt: today, skipReason: why })
  return { ok: true, sessions: result() }
}

/** The last day I logged or skipped, if it can be taken back: the oldest ones never said what they changed. */
export function lastUndoable(sessions: readonly TrainingSession[]): TrainingSession | null {
  const last = inLine(sessions).findLast((s) => s.status !== 'planned')
  return last && (last.status === 'skipped' || last.applied) ? last : null
}

/** Takes that day back, with every weight it changed. `entry`: what was in it, to go on from. A skip had nothing. */
export function undoLast(
  sessions: readonly TrainingSession[],
): { id: string; entry: Entry | null; sessions: TrainingSession[] } | null {
  const last = lastUndoable(sessions)
  if (!last) return null
  const { edit, result } = editor(sessions)
  for (const { id, key, field, from } of (last.applied ?? []).toReversed()) {
    const lift = liftOf(edit(id), key)
    if (!lift) continue
    if (field === 'best') lift.best = from
    else if (from !== null) lift.load = from
  }
  const mine = edit(last._id)!
  mine.status = 'planned'
  if (last.status === 'skipped') {
    delete mine.skippedAt
    delete mine.skipReason
    return { id: last._id, entry: null, sessions: result() }
  }
  const { lifts = {}, done = {}, notes = '' } = last.log
  const entry: Entry = { lifts, done, notes, date: last.loggedAt! }
  mine.loggedAt = null
  mine.log = {}
  delete mine.applied
  return { id: last._id, entry, sessions: result() }
}

export interface LiftOutcome {
  key: string
  name: string
  reps: number[]
  kg: number
  /** The weight from now on. None: it stays. */
  next: number | null
  /** The days that got it */
  days: number[]
  /** A new best */
  best: boolean
}

/** What a logged day did, lift by lift. Worked out from the log, so it's the same after a reload. */
export function outcome(sessions: readonly TrainingSession[], s: TrainingSession): LiftOutcome[] {
  const changes = s.applied ?? []
  return s.lifts.flatMap((lift) => {
    const { key, name } = lift
    const sets = s.log.lifts?.[key] ?? []
    const record = changes.find((c) => c.id === s._id && c.key === key && c.field === 'best')
    const before = record ? { ...lift, best: record.from } : lift
    const verdict = evaluate(before, sets, lastSets(sessions, key, s.order))
    if (verdict.state === 'pending') return []
    const moved = changes.filter((c) => c.key === key && c.field === 'load').map((c) => c.id)
    return [
      {
        key,
        name,
        reps: sets.map((x) => x.reps),
        kg: verdict.kg,
        next: verdict.next,
        days: inLine(sessions).flatMap((x) => (moved.includes(x._id) ? [x.day] : [])),
        best: record !== undefined,
      },
    ]
  })
}

/** Days to wait before a session, by its place in line: three of them make a week. */
const gapBefore = (order: number) => [2, 2, 3][(((order - 2) % 3) + 3) % 3]

/** When the next session is. Never before today: nothing is owed. */
export function dueDay(sessions: readonly TrainingSession[], today = isoDay()): string | null {
  const line = inLine(sessions)
  const next = line.find((s) => s.status === 'planned')
  if (!next) return null
  const last = line
    .flatMap((s) => (s.status === 'done' ? [s.loggedAt!] : []))
    .sort()
    .at(-1)
  if (!last) return today
  const due = new Date(`${last}T12:00`)
  due.setDate(due.getDate() + gapBefore(next.order))
  const day = isoDay(due)
  return day < today ? today : day
}
