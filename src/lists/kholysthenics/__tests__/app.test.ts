// The app and this site live at the same address, so they share this browser's storage.

import { afterEach, describe, expect, it, vi } from 'vitest'
import { onStored, readStored } from '../../../shared/storage'
import { followApp, takeFromApp } from '../app'
import { readLog, STORAGE_KEY } from '../state'
import { appSessions, day10Done, keepInApp, SYNCED_AT } from './sample'

const statusOf = (day: number) => readLog().sessions.find((s) => s.day === day)?.status
let stop = () => {}
afterEach(() => {
  stop()
  stop = () => {}
  vi.restoreAllMocks()
})

describe('taking my workouts from the app', () => {
  it('copies them, with the time the app last spoke to its own storage', () => {
    keepInApp()
    takeFromApp()
    expect(readLog().at).toBe(SYNCED_AT)
    expect(readLog().sessions).toHaveLength(12)
  })

  it('does nothing in a browser without the app', () => {
    takeFromApp()
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    for (const empty of [[], {}, 'x']) {
      keepInApp(empty)
      takeFromApp()
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    }
  })

  it('never empties what I have', () => {
    keepInApp()
    takeFromApp()
    keepInApp([], '2026-12-24T09:00:00.000Z')
    takeFromApp()
    expect(readLog().sessions).toHaveLength(12)
  })

  it('has a workout the app could not send yet', () => {
    keepInApp()
    localStorage.setItem('kh.pending', JSON.stringify([{ upserts: [day10Done()], message: 'm' }, 'broken']))
    takeFromApp()
    expect(statusOf(10)).toBe('done')
    expect(readLog().sessions).toHaveLength(12)
  })

  it('also when I had a copy from before I logged it', () => {
    keepInApp()
    takeFromApp()
    localStorage.setItem('kh.pending', JSON.stringify([{ upserts: [day10Done()], message: 'm' }]))
    takeFromApp()
    expect(statusOf(10)).toBe('done')
  })

  it('writes nothing when nothing is new', () => {
    keepInApp()
    takeFromApp()
    const heard = vi.fn()
    stop = onStored(heard)
    keepInApp(appSessions(), '2026-12-24T09:00:00.000Z')
    takeFromApp()
    expect(heard).not.toHaveBeenCalled()
  })

  it('an app that was not opened for a while never brings old workouts back', () => {
    const logged = appSessions().map((s) => (s.day === 10 ? day10Done() : s))
    keepInApp(logged, '2026-12-24T09:00:00.000Z')
    takeFromApp()
    keepInApp(appSessions(), SYNCED_AT)
    takeFromApp()
    expect(statusOf(10)).toBe('done')
  })

  it('a workout I take back in the app is taken back here', () => {
    const logged = appSessions().map((s) => (s.day === 10 ? day10Done() : s))
    keepInApp(logged)
    takeFromApp()
    keepInApp(appSessions(), '2026-12-24T09:00:00.000Z')
    takeFromApp()
    expect(statusOf(10)).toBe('planned')
  })

  it("only reads: it never writes the app's storage, and never looks at its key to GitHub", () => {
    localStorage.setItem('kh.token', 'made-up')
    keepInApp()
    const get = vi.spyOn(Storage.prototype, 'getItem')
    const set = vi.spyOn(Storage.prototype, 'setItem')
    const remove = vi.spyOn(Storage.prototype, 'removeItem')
    takeFromApp()
    expect(
      get.mock.calls
        .map(([k]) => k)
        .filter((k) => k.startsWith('kh.'))
        .sort(),
    ).toEqual(['kh.lastSync', 'kh.pending', 'kh.sessions'])
    expect(set.mock.calls.map(([k]) => k)).toEqual([STORAGE_KEY])
    expect(remove).not.toHaveBeenCalled()
    expect(JSON.stringify(readStored(STORAGE_KEY))).not.toContain('made-up')
  })
})

describe('while the page is open', () => {
  it('follows the app in another tab, and looks again when I come back', () => {
    stop = followApp()
    expect(readLog().sessions).toHaveLength(0)
    keepInApp()
    window.dispatchEvent(new StorageEvent('storage', { key: 'kh.sessions' }))
    expect(readLog().sessions).toHaveLength(12)

    localStorage.setItem('kh.pending', JSON.stringify([{ upserts: [day10Done()], message: 'm' }]))
    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }))
    expect(statusOf(10)).toBe('planned')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(statusOf(10)).toBe('done')
  })

  it('stops when asked', () => {
    followApp()()
    keepInApp()
    window.dispatchEvent(new StorageEvent('storage', { key: 'kh.sessions' }))
    document.dispatchEvent(new Event('visibilitychange'))
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
