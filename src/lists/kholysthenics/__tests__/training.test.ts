// The log itself: checked, never changed by being read, and safe when two devices have one.

import { describe, expect, it } from 'vitest'
import { fileText, mergeTraining, parseTraining, planLoad, problemIn, readFile } from '../training'
import type { TrainingSession } from '../training'
import { session, training } from './training-sample'

const change = (sessions: TrainingSession[], n: number, more: object) =>
  sessions.map((s) => (s.day === n ? ({ ...s, ...more } as TrainingSession) : s))
const doneOn = (loggedAt: string) => ({ status: 'done', loggedAt, log: { lifts: {}, done: {}, notes: '' } })
const statusOf = (sessions: TrainingSession[], n: number) => session(sessions, n).status

describe('reading a log', () => {
  it('a file comes back byte for byte, with everything I never look at', () => {
    const odd = training().map((s, i) => ({ returnWeek: i > 9, ...s, due: '2031-01-01', later: { b: 1, a: [null] } }))
    const text = JSON.stringify(odd, null, 1)
    const read = readFile(text)
    if (!read.ok) throw new Error(read.problem)
    // the way it goes to my account and back
    const stored = JSON.parse(JSON.stringify(parseTraining({ sessions: read.sessions })))
    expect(fileText(parseTraining(stored).sessions)).toBe(text)
  })

  it('keeps the good sessions when one is broken, and is empty for anything else', () => {
    const sessions = training()
    expect(parseTraining({ sessions: [null, {}, ...sessions, { ...sessions[0], day: 'one' }] })).toEqual({ sessions })
    for (const x of [null, 'x', 7, [], {}, { sessions: 'no' }]) expect(parseTraining(x)).toEqual({ sessions: [] })
  })

  it.each<[string, object]>([
    ['_id', { _id: '' }],
    ['day', { day: 1.5 }],
    ['type', { type: 'Yoga' }],
    ['order', { order: '3' }],
    ['block', { block: '' }],
    ['status', { status: 'maybe' }],
    ['loggedAt', { loggedAt: '24 December' }],
    ['loggedAt', { status: 'done', loggedAt: null }],
    ['skill', { skill: { name: 'Hold' } }],
    ['work', { work: ['rows'] }],
    ['log', { log: null }],
    ['log', { log: { lifts: { pullup: [{ reps: null, kg: 5 }] } } }],
    ['log', { log: { notes: 5 } }],
    ['applied', { applied: [{ id: 'x' }] }],
    ['lifts', { lifts: [{ key: 'pullup' }] }],
    ['lifts', { lifts: [{ ...training()[9].lifts[0], sets: 0 }] }],
    ['lifts', { lifts: [{ ...training()[9].lifts[0], best: undefined }] }],
    ['lifts', { lifts: [{ ...training()[9].lifts[0], maxLoad: 'heavy' }] }],
  ])('finds what is wrong: %s', (field, broken) => {
    expect(problemIn(training()[9])).toBeNull()
    expect(problemIn({ ...training()[9], ...broken })).toBe(field)
  })

  it.each([
    ['not a file of mine', 'This file is not a training log. Nothing changed.', 'hello'],
    ['something else in JSON', 'This file is not a training log. Nothing changed.', '{"watched":[]}'],
    ['an empty list', 'This file has no sessions in it. Nothing changed.', '[]'],
    [
      'a broken session',
      'Session 2 in this file has a problem with "status". Nothing changed.',
      JSON.stringify(change(training(), 2, { status: 'x' })),
    ],
    [
      'the same session twice',
      'Session 2 in this file has the same _id as another one. Nothing changed.',
      JSON.stringify([training()[0], training()[0]]),
    ],
  ])('says so for %s', (_name, problem, text) => {
    expect(readFile(text)).toEqual({ ok: false, problem })
  })
})

describe('loading a file', () => {
  const block = [15, 16].map(
    (n) => ({ ...training()[10], _id: `new-${n}`, day: n, order: n, block: '15-16' }) as TrainingSession,
  )

  it('the first time: all of it', () => {
    const plan = planLoad([], training())
    expect(plan.sessions).toEqual(training())
    expect(plan.question).toBe('This file has 14 sessions: 8 done, 1 skipped and 5 planned. Load them?')
  })

  it('my next block: only the new sessions', () => {
    const plan = planLoad(training(), [...training(), ...block])
    expect(plan.sessions).toEqual([...training(), ...block])
    expect(plan.question).toBe('This file has 2 new sessions, day 15 to day 16. Load them?')
    expect(planLoad(training(), [...training(), block[0]]).question).toBe(
      'This file has 1 new session, day 15. Load it?',
    )
  })

  it('a changed plan, and what I logged somewhere else', () => {
    const file = change(change(training(), 14, { work: [] }), 10, doneOn('2026-12-24'))
    const plan = planLoad(training(), file)
    expect(plan.sessions).toEqual(file)
    expect(plan.question).toBe('This file changes day 10 and day 14. Load it?')
  })

  it('a new block that starts counting again is refused: it would land between old days', () => {
    const again = [{ ...block[0], order: 7 }]
    expect(planLoad(training(), [...training(), ...again])).toEqual({
      sessions: null,
      message: 'Day 7 and day 15 have the same "order" in this file. Nothing changed.',
    })
  })

  it('never touches what I logged or skipped here', () => {
    const mine = change(training(), 10, { status: 'skipped', skippedAt: '2026-12-24', skipReason: 'made up' })
    const file = change(change(training(), 10, doneOn('2026-12-24')), 9, { log: {} })
    expect(planLoad(mine, file)).toEqual({ sessions: null, message: 'Nothing new in this file. Nothing changed.' })
  })

  it('a file from before my last session: my weights stay, the new sessions come', () => {
    const mine = change(change(training(), 10, doneOn('2026-12-24')), 14, { work: [] })
    const plan = planLoad(mine, [...training(), ...block])
    expect(plan.sessions).toEqual([...mine, ...block])
    expect(plan.question).toBe(
      'This file has 2 new sessions, day 15 to day 16. It is from before I logged day 10, so only these come in. Load them?',
    )
    expect(planLoad(mine, training()).message).toBe('Nothing new in this file. Nothing changed.')
  })
})

describe('two devices', () => {
  const base = () => ({ sessions: training() })
  const with10 = (more: object) => ({ sessions: change(training(), 10, more) })
  const logged = () => with10(doneOn('2026-12-24'))
  const skipped = () => with10({ status: 'skipped', skippedAt: '2026-12-24', skipReason: 'made up' })

  it('what one of them changed wins, whichever it is', () => {
    expect(mergeTraining(base(), logged(), base())).toEqual(logged())
    expect(mergeTraining(base(), base(), logged())).toEqual(logged())
    // taken back
    expect(mergeTraining(logged(), base(), logged())).toEqual(base())
    expect(mergeTraining(logged(), logged(), base())).toEqual(base())
  })

  it('each changed another session: both stay', () => {
    const plan = { sessions: change(training(), 14, { work: [] }) }
    const both = mergeTraining(base(), logged(), plan)
    expect(statusOf(both.sessions, 10)).toBe('done')
    expect(session(both.sessions, 14).work).toEqual([])
  })

  it('both changed the same one: what I did beats what I skipped, and that beats a plan', () => {
    const plan = with10({ work: [] })
    for (const [a, b, wins] of [
      [logged(), skipped(), 'done'],
      [skipped(), plan, 'skipped'],
      [logged(), plan, 'done'],
    ] as const) {
      expect(statusOf(mergeTraining(base(), a, b).sessions, 10)).toBe(wins)
      expect(statusOf(mergeTraining(base(), b, a).sessions, 10)).toBe(wins)
    }
    const there = with10(doneOn('2026-12-23'))
    expect(mergeTraining(base(), logged(), there)).toEqual(logged())
  })

  it('an old copy on a device that never signed in brings nothing back', () => {
    expect(mergeTraining(undefined, base(), logged())).toEqual(logged())
    expect(mergeTraining(undefined, logged(), base())).toEqual(logged())
    const newer = { sessions: change(training(), 13, { work: [] }) }
    expect(mergeTraining(undefined, base(), newer)).toEqual(newer)
  })

  it('an empty side never empties the other, and no session is ever lost', () => {
    const none = { sessions: [] }
    for (const agreed of [undefined, base()]) {
      expect(mergeTraining(agreed, none, base())).toEqual(base())
      expect(mergeTraining(agreed, base(), none)).toEqual(base())
    }
    const short = { sessions: training().slice(0, 12) }
    expect(mergeTraining(base(), short, base())).toEqual(base())
    expect(mergeTraining(base(), base(), short)).toEqual(base())
  })
})
