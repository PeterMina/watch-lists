// The streak on two devices with one account.

import { describe, expect, it } from 'vitest'
import { isListKey, SYNCED } from '../lists'
import { reconcile, sameList } from '../plan'

const KEY = 'streak-v1'
const marks = (...days: string[]) => ({ days })

/** One device sends, the other hears it and sends, and the first hears that. */
function sync(base: unknown, one: unknown, two: unknown) {
  const first = reconcile(KEY, base, one, base)
  const cloud = first.send ?? first.merged
  const second = reconcile(KEY, base, two, cloud)
  const after = second.send ?? cloud
  const back = reconcile(KEY, first.merged, first.setLocal ?? one, after)
  expect(back.send).toBeUndefined()
  expect(sameList(KEY, back.merged, second.merged)).toBe(true)
  return (back.merged as { days: string[] }).days
}

describe('the streak on two devices', () => {
  it('goes to the account', () => {
    expect(isListKey(KEY)).toBe(true)
  })

  it('both offline on different days: every day stays', () => {
    const base = marks('2026-12-20 boot')
    const laptop = marks('2026-12-20 boot', '2026-12-21 eng')
    const phone = marks('2026-12-20 boot', '2026-12-22 nah')
    expect(sync(base, laptop, phone)).toEqual(['2026-12-20 boot', '2026-12-21 eng', '2026-12-22 nah'])
  })

  it('both on the same day: the lists of both, each once', () => {
    const laptop = marks('2026-12-24 boot', '2026-12-24 eng')
    const phone = marks('2026-12-24 boot', '2026-12-24 nah')
    expect(sync(marks(), laptop, phone)).toEqual(['2026-12-24 boot', '2026-12-24 eng', '2026-12-24 nah'])
  })

  it('the first sign-in on a device keeps the days of both', () => {
    expect(sync(undefined, marks('2026-12-23 boot'), marks('2026-12-24 nah'))).toHaveLength(2)
  })

  it('a day taken back on one device goes on the other too', () => {
    const base = marks('2026-12-23 boot', '2026-12-24 boot')
    expect(sync(base, marks('2026-12-23 boot'), base)).toEqual(['2026-12-23 boot'])
  })

  it("the laptop takes its tick back while the phone, offline, ticked the same list: the phone's day stays", () => {
    const base = marks('2026-12-23 boot', '2026-12-24 boot a1')
    const laptop = marks('2026-12-23 boot')
    const phone = marks('2026-12-23 boot', '2026-12-24 boot a1', '2026-12-24 boot b2')
    expect(sync(base, laptop, phone)).toEqual(['2026-12-23 boot', '2026-12-24 boot b2'])
    expect(sync(base, phone, laptop)).toEqual(['2026-12-23 boot', '2026-12-24 boot b2'])
  })

  it('both make an old day shorter, or only one of them: the day stays', () => {
    const long = marks('2026-12-01 boot a1', '2026-12-01 boot b2')
    const short = marks('2026-12-01 boot')
    expect(sync(long, short, long)).toEqual(['2026-12-01 boot'])
    expect(sync(long, short, short)).toEqual(['2026-12-01 boot'])
  })

  it('has nothing for "Clear my ticks" to take away', () => {
    expect(SYNCED[KEY].hasTicks(marks('2026-12-23 boot'))).toBe(false)
  })
})
