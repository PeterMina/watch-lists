// My workouts on two devices with one account, and the few words the home page needs.

import { describe, expect, it, vi } from 'vitest'
import { isListKey, SYNCED } from '../../../sync/lists'
import { reconcile } from '../../../sync/plan'
import { logOf } from '../model'
import { readTraining, saveTraining, STORAGE_KEY, summaryOf } from '../state'
import type { TrainingSession } from '../training'
import { day10Done, sampleSessions } from './sample'

const before = () => ({ sessions: sampleSessions() })
const after = () => ({ sessions: day10Done() })
const of = (sessions: TrainingSession[]) => logOf({ sessions })
const TODAY = '2026-12-24'

describe('in this browser', () => {
  it('comes back as it was saved', () => {
    expect(saveTraining(sampleSessions())).toBe(true)
    expect(readTraining()).toEqual(before())
  })

  it('says so when the browser has no room for it', () => {
    saveTraining(sampleSessions())
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    expect(saveTraining(day10Done())).toBe(false)
    full.mockRestore()
    expect(readTraining()).toEqual(before())
  })
})

describe('on two devices', () => {
  it('goes to the account, under a name of its own', () => {
    expect(isListKey(STORAGE_KEY)).toBe(true)
    // an old tab still writes the small copy there
    expect(isListKey('kholysthenics-v1')).toBe(false)
    expect(reconcile(STORAGE_KEY, undefined, before(), undefined).send).toEqual(before())
  })

  it('a day logged on one of them reaches the other, and no more is said', () => {
    for (const base of [undefined, before()]) {
      const phone = reconcile(STORAGE_KEY, base, after(), before())
      expect(phone).toEqual({ merged: after(), send: after() })
      const laptop = reconcile(STORAGE_KEY, base, before(), after())
      expect(laptop).toEqual({ merged: after(), setLocal: after() })
    }
    expect(reconcile(STORAGE_KEY, after(), after(), after())).toEqual({ merged: after() })
  })

  it('a day I take back is taken back everywhere', () => {
    expect(reconcile(STORAGE_KEY, after(), before(), after())).toEqual({ merged: before(), send: before() })
    expect(reconcile(STORAGE_KEY, after(), after(), before())).toEqual({ merged: before(), setLocal: before() })
  })

  it('an empty copy never wins', () => {
    const step = reconcile(STORAGE_KEY, before(), null, before())
    expect(step).toEqual({ merged: before(), setLocal: before() })
    expect(reconcile(STORAGE_KEY, undefined, null, undefined).send).toBeUndefined()
  })

  it('has nothing that "Clear" takes away', () => {
    expect(SYNCED[STORAGE_KEY].hasTicks(before())).toBe(false)
  })
})

describe('for the home page', () => {
  it("what's next, and how far the block is", () => {
    expect(summaryOf(logOf(before()), TODAY)).toEqual({
      next: 'Day 10, Pull: weighted pull ups at +17.5 kg',
      kg: 17.5,
      block: ['done', 'skipped', 'done', 'next', 'planned', 'planned'],
      done: 2,
      total: 6,
      all: 8,
      since: 'October',
    })
  })

  it('a session without a lift, or with my own weight only', () => {
    const app = sampleSessions().slice(10)
    expect(summaryOf(of(app), TODAY)).toMatchObject({
      next: 'Day 11, Supersets: sample hold, tuck',
      kg: null,
    })
    expect(summaryOf(of(app.slice(1)), TODAY)?.next).toBe('Day 12, Legs: pistol squat')
  })

  it('a finished block, and no block', () => {
    const app = sampleSessions().map((s) =>
      s.block === '7-12' ? { ...s, status: 'done' as const, loggedAt: TODAY } : s,
    )
    expect(summaryOf(of(app), TODAY)).toMatchObject({ next: null, done: 6, total: 6 })
    expect(summaryOf(of(app.slice(0, 6)), TODAY)).toMatchObject({
      next: null,
      block: [],
      total: 0,
      all: 6,
    })
  })

  it('nothing here', () => {
    expect(summaryOf(of([]), TODAY)).toBeNull()
  })
})
