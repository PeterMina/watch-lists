// The rules I train by. They come from the app, and so do most of these cases, with made-up numbers.

import { describe, expect, it } from 'vitest'
import { dueDay, evaluate, lastSets, lastUndoable, logDay, outcome, skipDay, undoLast } from '../rules'
import { fileText, type TrainingLift, type TrainingSession } from '../training'
import { entry, session, sets, TODAY, training } from './training-sample'

const pullup = training()[9].lifts[0]
const squat: TrainingLift = {
  key: 'squat',
  name: 'Squat',
  load: 30,
  sets: 3,
  repMin: 8,
  repMax: 12,
  best: null,
  maxLoad: 30,
  progress: 'reps',
}

describe('what a lift earned', () => {
  it('nothing until every set has reps', () => {
    expect(evaluate(pullup, [{ reps: 6, kg: 17.5 }, null, null], null)).toEqual({ state: 'pending' })
    expect(evaluate(pullup, sets(17.5, 6, 6), null)).toEqual({ state: 'pending' })
  })

  it('all sets at the top: the fast step under my best, the slow one from there on', () => {
    expect(evaluate(pullup, sets(17.5, 6, 6, 6), null)).toMatchObject({ state: 'up', kg: 17.5, step: 5, next: 22.5 })
    expect(evaluate(pullup, sets(17.5, 7, 6, 9), null)).toMatchObject({ state: 'up' })
    expect(evaluate(pullup, sets(32.5, 6, 6, 6), null)).toMatchObject({ state: 'up', step: 2.5, next: 35 })
    const plain = { ...pullup, increment: undefined, incrementFast: undefined }
    expect(evaluate(plain, sets(17.5, 6, 6, 6), null)).toMatchObject({ next: 22.5 })
    expect(evaluate({ ...plain, best: null }, sets(17.5, 6, 6, 6), null)).toMatchObject({ next: 20 })
  })

  it('counts with the lightest set', () => {
    expect(evaluate(pullup, [...sets(17.5, 6, 6), ...sets(15, 6)], null)).toMatchObject({ kg: 15, next: 20 })
  })

  it('in range: the weight stays', () => {
    expect(evaluate(pullup, sets(17.5, 6, 5, 4), null)).toEqual({ state: 'hold', kg: 17.5, next: null, capped: false })
  })

  it('a miss stays, two in a row go one step down', () => {
    expect(evaluate(pullup, sets(17.5, 5, 4, 3), null)).toMatchObject({ state: 'miss', next: null })
    expect(evaluate(pullup, sets(17.5, 5, 4, 3), sets(17.5, 6, 5, 4))).toMatchObject({ state: 'miss', next: null })
    expect(evaluate(pullup, sets(17.5, 5, 4, 3), sets(17.5, 3, 4, 4))).toMatchObject({ state: 'drop', next: 15 })
    expect(evaluate(pullup, sets(0, 5, 4, 3), sets(0, 3, 4, 4))).toMatchObject({ state: 'drop', next: 0 })
  })

  it('a lift at its top weight never goes up or down', () => {
    expect(evaluate(squat, sets(30, 12, 12, 12), null)).toMatchObject({ state: 'cap', next: null })
    expect(evaluate(squat, sets(30, 6, 6, 6), sets(30, 6, 7, 7))).toMatchObject({ state: 'miss', next: null })
    const byWeight = { ...squat, progress: undefined }
    expect(evaluate(byWeight, sets(27.5, 12, 12, 12), null)).toMatchObject({ state: 'up', next: 30 })
    expect(evaluate({ ...byWeight, increment: 5 }, sets(27.5, 12, 12, 12), null)).toMatchObject({ next: 30 })
    expect(evaluate(byWeight, sets(30, 12, 12, 12), null)).toMatchObject({ state: 'cap' })
  })

  it('my own weight has no kilos to add', () => {
    expect(evaluate({ ...pullup, bodyweight: true }, sets(5, 6, 6, 6), null)).toMatchObject({ state: 'cap', kg: 0 })
  })
})

describe('the last time I did a lift', () => {
  it('looks back from a session, at done ones only', () => {
    expect(lastSets(training(), 'pullup', 10)).toEqual(sets(12.5, 6, 5, 4))
    expect(lastSets(training(), 'pullup', 7)).toBeNull()
    expect(lastSets(training(), 'squat', 12)).toBeNull()
  })
})

const log = (sessions: TrainingSession[], id: string, e = entry(), today = TODAY) => {
  const r = logDay(sessions, id, e, today)
  if (!r.ok) throw new Error(r.problem)
  return r.sessions
}

describe('logging a day', () => {
  it('writes down what I did, and touches nothing else', () => {
    const before = training()
    const e = entry({}, { done: { 0: true, 1: false, 2: true }, notes: 'made up' })
    const after = log(before, 'block-10', { ...e, lifts: { pullup: sets(17.5, 6, 5, 5) } })
    expect(session(after, 10)).toEqual({
      ...session(before, 10),
      status: 'done',
      loggedAt: TODAY,
      log: { lifts: { pullup: sets(17.5, 6, 5, 5) }, done: { 0: true, 1: false, 2: true }, notes: 'made up' },
      applied: [],
    })
    expect(after.filter((s) => s.day !== 10)).toEqual(before.filter((s) => s.day !== 10))
    expect(before).toEqual(training())
  })

  it('a day with no lifts', () => {
    const after = log(
      training().map((s) => (s.day === 10 ? { ...s, lifts: [] } : s)),
      'block-10',
    )
    expect(session(after, 10)).toMatchObject({ status: 'done', log: { lifts: {} }, applied: [] })
  })

  it('keeps the order things have in the file', () => {
    const after = log(training(), 'block-10', entry({ pullup: sets(17.5, 6, 6, 6) }))
    expect(after.map((s) => s._id)).toEqual(training().map((s) => s._id))
    expect(Object.keys(session(after, 10))).toEqual([...Object.keys(session(training(), 10)), 'applied'])
  })

  it('more weight for the next times', () => {
    const after = log(training(), 'block-10', entry({ pullup: sets(17.5, 6, 6, 6) }))
    expect(session(after, 13).lifts[0].load).toBe(22.5)
    expect(session(after, 10).applied).toEqual([{ id: 'block-13', key: 'pullup', field: 'load', from: 17.5, to: 22.5 }])
  })

  it('a new best goes to every session of the lift, done ones too', () => {
    const after = log(training(), 'block-10', entry({ pullup: sets(35, 6, 6, 6) }))
    expect([7, 10, 13].map((n) => session(after, n).lifts[0].best)).toEqual([35, 35, 35])
    expect(session(after, 13).lifts[0].load).toBe(37.5)
  })

  it('no best for a lift that is still finding its weight', () => {
    const start = training().map((s) => ({ ...s, lifts: s.lifts.map((l) => ({ ...l, best: null })) }))
    const after = log(start, 'block-10', entry({ pullup: sets(35, 6, 6, 6) }))
    expect(session(after, 13).lifts[0].best).toBeNull()
  })

  it.each<[string, string, object, string]>([
    ['a set is missing', 'block-10', { lifts: { pullup: sets(17.5, 6, 6) } }, 'every set of weighted pull ups'],
    ['no sets at all', 'block-10', {}, 'every set of weighted pull ups'],
    ['no date', 'block-10', { lifts: { pullup: sets(17.5, 6, 6, 6) }, date: '' }, 'Pick the day I trained.'],
    ['tomorrow', 'block-10', { lifts: { pullup: sets(17.5, 6, 6, 6) }, date: '2026-12-25' }, "hasn't come yet"],
    ['it is logged', 'block-9', {}, 'Day 9 is already logged.'],
    ['it was skipped', 'block-8', {}, 'Day 8 was skipped.'],
    ['it is gone', 'nothing', {}, "isn't in my log any more"],
  ])('says no when %s', (_why, id, more, words) => {
    const r = logDay(training(), id, entry({}, more), TODAY)
    expect(r).toMatchObject({ ok: false, problem: expect.stringContaining(words) })
  })
})

describe('skipping a day', () => {
  it('needs a reason, and moves no weight', () => {
    const r = skipDay(training(), 'block-10', '  made up  ', TODAY)
    if (!r.ok) throw new Error(r.problem)
    expect(session(r.sessions, 10)).toEqual({
      ...session(training(), 10),
      status: 'skipped',
      skippedAt: TODAY,
      skipReason: 'made up',
    })
    expect(r.sessions.filter((s) => s.day !== 10)).toEqual(training().filter((s) => s.day !== 10))
    expect(skipDay(training(), 'block-10', '   ', TODAY)).toMatchObject({ ok: false })
    expect(skipDay(training(), 'block-9', 'x', TODAY)).toMatchObject({ ok: false, problem: 'Day 9 is already logged.' })
    expect(skipDay(r.sessions, 'block-10', 'x', TODAY)).toMatchObject({ ok: false })
  })
})

describe('taking the last one back', () => {
  it('leaves the file exactly as it was, with what I had tapped', () => {
    const e = entry({ pullup: sets(35, 6, 6, 6) }, { done: { 1: true }, notes: 'ok', date: '2026-12-23' })
    const undone = undoLast(log(training(), 'block-10', e))!
    expect(undone.id).toBe('block-10')
    expect(undone.entry).toEqual(e)
    expect(fileText(undone.sessions)).toBe(fileText(training()))
  })

  it('a skip', () => {
    const r = skipDay(training(), 'block-10', 'made up', TODAY)
    if (!r.ok) throw new Error(r.problem)
    expect(lastUndoable(r.sessions)?.day).toBe(10)
    const undone = undoLast(r.sessions)!
    expect(session(undone.sessions, 10)).toEqual(session(training(), 10))
    expect(undone.entry).toBeNull()
  })

  it('nothing to take back when it was all logged before the app could', () => {
    const sessions = training().filter((s) => s.day !== 8)
    expect(lastUndoable(sessions)).toBeNull()
    expect(undoLast(sessions)).toBeNull()
  })
})

describe('what a logged day changed', () => {
  const after = (kg: number, ...reps: number[]) => {
    const sessions = log(training(), 'block-10', entry({ pullup: sets(kg, ...reps) }))
    return outcome(sessions, session(sessions, 10))
  }

  it('the reps, the weight, and which day it moved', () => {
    expect(after(17.5, 6, 6, 6)).toEqual([
      { key: 'pullup', name: 'Weighted pull ups', reps: [6, 6, 6], kg: 17.5, next: 22.5, days: [13], best: false },
    ])
    expect(after(17.5, 6, 5, 5)).toMatchObject([{ next: null, days: [], best: false }])
    expect(after(35, 6, 6, 6)).toMatchObject([{ next: 37.5, days: [13], best: true }])
  })

  it('also when no session is left to move', () => {
    const short = training().slice(0, 12)
    const sessions = log(short, 'block-10', entry({ pullup: sets(35, 6, 6, 6) }))
    expect(outcome(sessions, session(sessions, 10))).toMatchObject([{ next: 37.5, days: [], best: true }])
  })
})

describe('when the next one is', () => {
  // the gaps go 2, 2, 3 days, starting before the second session of a block
  it('counts from the last day I trained', () => {
    const start = (order: number, loggedAt: string, today: string) => {
      const s = training().map((x) => (x.day === 10 ? { ...x, order } : x.day === 9 ? { ...x, order: 0, loggedAt } : x))
      return dueDay(s, today)
    }
    expect(start(2, '2026-12-23', '2026-12-23')).toBe('2026-12-25')
    expect(start(3, '2026-12-23', '2026-12-23')).toBe('2026-12-25')
    expect(start(4, '2026-12-23', '2026-12-23')).toBe('2026-12-26')
    expect(start(5, '2026-12-30', '2026-12-30')).toBe('2027-01-01')
  })

  it('nothing is owed: a late one is today, and a skip moves nothing', () => {
    expect(dueDay(training(), '2027-01-20')).toBe('2027-01-20')
    const r = skipDay(training(), 'block-10', 'made up', '2027-01-20')
    expect(r.ok && dueDay(r.sessions, '2026-12-24')).toBe('2026-12-25')
  })

  it('today when I never trained, and none when nothing is planned', () => {
    const fresh = training().filter((s) => s.status === 'planned')
    expect(dueDay(fresh, TODAY)).toBe(TODAY)
    expect(
      dueDay(
        training().filter((s) => s.status !== 'planned'),
        TODAY,
      ),
    ).toBeNull()
  })
})

describe('taking back a day with no lift', () => {
  const logged = (sessions: TrainingSession[], n: number, lifts = {}) => {
    const done = logDay(sessions, session(sessions, n)._id, entry(lifts), TODAY)
    if (!done.ok) throw new Error(done.problem)
    return done.sessions
  }
  const ten = logged(training(), 10, { pullup: sets(17.5, 6, 6, 6) })

  it('it is that day, never the one before it', () => {
    const eleven = logged(ten, 11)
    expect(session(eleven, 11).lifts).toEqual([])
    expect(lastUndoable(eleven)?.day).toBe(11)
    expect(undoLast(eleven)?.sessions).toEqual(ten)
  })

  it('nothing is offered when the last day cannot be taken back, also when an older one can', () => {
    const old = ten.map((s) => (s.day === 11 ? { ...s, status: 'done' as const, loggedAt: TODAY } : s))
    expect(lastUndoable(old)).toBeNull()
    expect(undoLast(old)).toBeNull()
  })
})
