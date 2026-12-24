// My workouts on two devices with one account, and the few words the home page needs.

import { describe, expect, it } from 'vitest'
import { isListKey, SYNCED } from '../../../sync/lists'
import { reconcile } from '../../../sync/plan'
import { fromApp, parseLog, type Log } from '../model'
import { STORAGE_KEY, summaryOf } from '../state'
import { appSessions, day10Done, SYNCED_AT } from './sample'

const LATER = '2026-12-24T09:00:00.000Z'
const before = (): Log => ({ at: SYNCED_AT, sessions: fromApp(appSessions()) })
const after = (at = LATER): Log => ({
  at,
  sessions: fromApp(appSessions().map((s) => (s.day === 10 ? day10Done() : s))),
})
const TODAY = '2026-12-24'

describe('on two devices', () => {
  it('goes to the account', () => {
    expect(isListKey(STORAGE_KEY)).toBe(true)
    expect(reconcile(STORAGE_KEY, undefined, before(), undefined).send).toEqual(before())
  })

  it('the newer copy wins, whichever side has it, and no more is said', () => {
    for (const base of [undefined, before()]) {
      const phone = reconcile(STORAGE_KEY, base, after(), before())
      expect(phone).toEqual({ merged: after(), send: after() })
      const laptop = reconcile(STORAGE_KEY, base, before(), after())
      expect(laptop).toEqual({ merged: after(), setLocal: after() })
    }
  })

  it('a laptop whose app was not opened for a while does not bring old workouts back', () => {
    // since they last agreed this laptop "changed" its copy, but to an older one
    const old = { ...before(), at: '2026-12-22T09:00:00.000Z' }
    expect(reconcile(STORAGE_KEY, before(), old, after()).merged).toEqual(after())
    expect(reconcile(STORAGE_KEY, after(), old, after()).merged).toEqual(after())
  })

  it('a workout logged with no internet reaches the account too', () => {
    // the app could not reach its own storage, so the time is the same
    const step = reconcile(STORAGE_KEY, before(), after(SYNCED_AT), before())
    expect(step.send).toEqual(after(SYNCED_AT))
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
    expect(summaryOf(before(), TODAY)).toEqual({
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
    const app = appSessions().slice(10)
    expect(summaryOf({ at: '', sessions: fromApp(app) }, TODAY)).toMatchObject({
      next: 'Day 11, Supersets: sample hold, tuck',
      kg: null,
    })
    expect(summaryOf({ at: '', sessions: fromApp(app.slice(1)) }, TODAY)?.next).toBe('Day 12, Legs: pistol squat')
  })

  it('a finished block, and no block', () => {
    const app = appSessions().map((s) => (s.block === '7-12' ? { ...s, status: 'done', loggedAt: TODAY } : s))
    expect(summaryOf({ at: '', sessions: fromApp(app) }, TODAY)).toMatchObject({ next: null, done: 6, total: 6 })
    expect(summaryOf({ at: '', sessions: fromApp(app.slice(0, 6)) }, TODAY)).toMatchObject({
      next: null,
      block: [],
      total: 0,
      all: 6,
    })
  })

  it('nothing here', () => {
    expect(summaryOf(parseLog(null), TODAY)).toBeNull()
  })
})
