// What I've tapped so far today, before the day is logged.

import { describe, expect, it } from 'vitest'
import { afterUndo, blankDraft, DRAFT_KEY, entryOf, fitDraft, hasBegun, nextUp, parseDraft, tasksOf } from '../draft'
import type { TrainingLift } from '../training'
import { session, sets, TODAY, training } from './training-sample'

const day10 = () => session(training(), 10)
const started = () => ({
  ...blankDraft(day10(), TODAY),
  sets: { pullup: [...sets(17.5, 6), null, null] },
  marks: { skill: 4, 0: 2, 1: 1 },
  notes: 'made up',
})

describe('the things to chalk', () => {
  it('the skill, then every line of the work, with how many times', () => {
    expect(tasksOf(day10())).toEqual([
      { id: 'skill', slot: '', text: 'Sample hold, tuck', sub: '4 times 9 sec', n: 4 },
      { id: '0', slot: 'Volume', text: 'Sample rows 11 reps', sub: '2 sets', n: 2 },
      { id: '1', slot: 'Volume', text: 'Sample push ups 13 reps', sub: '2 sets', n: 2 },
      { id: '2', slot: 'Accessories', text: 'Sample band pulls', sub: '', n: 1 },
    ])
  })

  it('reads the ways I write sets, and a day with no skill', () => {
    const rest = day10()
    delete rest.skill
    const work = ['Mu +5kg 1×3 sets', 'Hold 20s ×3 sets', 'Curls', 'Rows 10 × 1 sets', 'Odd ×999 sets'].map((text) => ({
      slot: 'Volume',
      text,
    }))
    expect(tasksOf({ ...rest, work }).map((t) => [t.text, t.n])).toEqual([
      ['Mu +5kg 1 reps', 3],
      ['Hold 20s', 3],
      ['Curls', 1],
      ['Rows 10 reps', 1],
      ['Odd', 20],
    ])
  })
})

describe('the draft', () => {
  it('starts empty, on the day I open it', () => {
    const draft = blankDraft(day10(), TODAY)
    expect(draft).toEqual({
      id: 'block-10',
      date: TODAY,
      sets: { pullup: [null, null, null] },
      kg: {},
      marks: {},
      notes: '',
      rest: null,
    })
    expect(hasBegun(draft)).toBe(false)
    expect(hasBegun(started())).toBe(true)
    expect(hasBegun({ ...draft, notes: 'x' })).toBe(true)
    expect(hasBegun({ ...draft, kg: { pullup: 20 } })).toBe(true)
  })

  it('comes back from the browser, and nothing broken does', () => {
    expect(parseDraft(JSON.parse(JSON.stringify(started())))).toEqual(started())
    for (const x of [null, 'x', [], {}, { ...started(), sets: 5 }, { ...started(), sets: { pullup: [{ reps: 'x' }] } }])
      expect(parseDraft(x)).toBeNull()
    expect(parseDraft({ ...started(), marks: null, kg: 3, notes: 4, rest: 'x' })).toMatchObject({
      marks: {},
      kg: {},
      notes: '',
      rest: null,
    })
    expect(DRAFT_KEY).toBe('kholysthenics-draft-v1')
  })

  it('fits a plan that changed under it, and keeps what I tapped', () => {
    const [pullup] = day10().lifts
    const dip: TrainingLift = { ...pullup, key: 'dip', sets: 2 }
    const more = fitDraft(started(), { ...day10(), lifts: [{ ...pullup, sets: 4 }, dip] })
    expect(more.sets).toEqual({ pullup: [...sets(17.5, 6), null, null, null], dip: [null, null] })
    const less = fitDraft(started(), { ...day10(), lifts: [{ ...pullup, sets: 1 }], work: [day10().work[0]] })
    expect(less.sets).toEqual({ pullup: sets(17.5, 6) })
    expect(less.marks).toEqual({ skill: 4, 0: 2 })
  })
})

describe('logging it', () => {
  it('an exercise is done when all its sets are', () => {
    expect(entryOf(started(), day10())).toEqual({
      lifts: { pullup: sets(17.5, 6) },
      done: { 0: true, 1: false, 2: false },
      notes: 'made up',
      date: TODAY,
    })
  })

  it('comes back after an undo: here with every mark, elsewhere with what the log knows', () => {
    const full = { ...started(), sets: { pullup: sets(20, 6, 6, 6) }, kg: { pullup: 20 } }
    const entry = entryOf(full, day10())
    expect(afterUndo(day10(), entry, full, TODAY)).toEqual(full)
    expect(afterUndo(day10(), entry, null, TODAY)).toEqual({ ...full, marks: { 0: 2 } })
    // a draft that was left behind on another device
    const old = { ...full, marks: { 0: 1, 1: 2 }, notes: 'old' }
    expect(afterUndo(day10(), entry, old, TODAY)).toEqual({ ...full, marks: { 0: 2, 1: 1 } })
  })

  it('after a skip, what I had begun is still there', () => {
    expect(afterUndo(day10(), null, started(), TODAY)).toEqual(started())
    expect(afterUndo(day10(), null, null, TODAY)).toEqual(blankDraft(day10(), TODAY))
    expect(afterUndo(day10(), null, { ...started(), id: 'other' }, TODAY)).toEqual(blankDraft(day10(), TODAY))
  })
})

describe('what comes next, while I rest', () => {
  const at = (change: object) => nextUp({ ...started(), ...change }, day10())

  it('goes through the day in order', () => {
    expect(at({ sets: { pullup: [null, null, null] }, marks: { skill: 1 } })).toBe('Sample hold, tuck, 2 of 4')
    expect(at({ sets: { pullup: [null, null, null] } })).toBe('Pull ups, set 1 at +17.5 kg')
    // no way back to the skill once I lift
    expect(at({ marks: {}, kg: { pullup: 20 } })).toBe('Pull ups, set 2 at +20 kg')
    expect(at({ sets: { pullup: sets(17.5, 6, 6, 6) } })).toBe('Sample push ups 13 reps, set 2')
    expect(at({ sets: { pullup: sets(17.5, 6, 6, 6) }, marks: { 0: 2, 1: 2 } })).toBe('Sample band pulls')
    expect(at({ sets: { pullup: sets(17.5, 6, 6, 6) }, marks: { 0: 2, 1: 2, 2: 1 } })).toBeNull()
  })
})
