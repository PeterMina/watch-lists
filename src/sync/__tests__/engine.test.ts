import { afterEach, describe, expect, it, vi } from 'vitest'
import { onStored, readStored, writeStored } from '../../shared/storage'
import type { Cloud, CloudUser } from '../cloud'
import { createSyncEngine, type SyncEngine } from '../engine'
import type { ListKey } from '../lists'
import type { Snapshot } from '../plan'

// Marvel Pace hides titles that aren't out yet, so fix today's date before the list is built.
vi.hoisted(() => vi.setSystemTime(new Date('2026-12-23T12:00:00')))

const CONAN = 'conan-pace-v1'
const ONE_PACE = 'onepace-log-v1'
const RECORD = 'watch-lists-sync-v1'
const peter: CloudUser = { uid: 'peter', name: 'Peter Mina' }
const conan = (...eps: number[]) => ({ watched: Object.fromEntries(eps.map((e) => [String(e), true])) })
const conanTicks = () => Object.keys((readStored(CONAN) as { watched?: object } | null)?.watched ?? {})

interface FakeOptions {
  data?: Snapshot
  user?: CloudUser
  current?: CloudUser | null
  signInError?: unknown
  writeError?: unknown
}

/** An account in memory. `push` is a change made on another device. */
function fakeCloud(o: FakeOptions = {}) {
  const store: Snapshot = { ...o.data }
  const calls = { writes: [] as [ListKey, unknown][], deleted: 0, signedOut: 0, reads: 0 }
  let signedIn: CloudUser | null = o.current ?? null
  let watcher: ((key: ListKey, data: unknown) => void) | null = null
  const cloud: Cloud = {
    currentUser: async () => signedIn,
    signIn: async () => {
      if (o.signInError) throw o.signInError
      signedIn = o.user ?? peter
      return signedIn
    },
    signOut: async () => {
      calls.signedOut++
      signedIn = null
    },
    deleteUser: async () => {
      calls.deleted++
    },
    readAll: async () => {
      calls.reads++
      return structuredClone(store)
    },
    write: async (_uid, key, data) => {
      if (o.writeError) throw o.writeError
      calls.writes.push([key, data])
      store[key] = data
    },
    watch: (_uid, onChange) => {
      watcher = onChange
      return () => {
        watcher = null
      }
    },
  }
  return { cloud, store, calls, push: (key: ListKey, data: unknown) => watcher?.(key, data) }
}

const engines: SyncEngine[] = []
const download = vi.fn()
function engineFor(fake: ReturnType<typeof fakeCloud>, ownerUid: string | null = 'peter') {
  const e = createSyncEngine({ loadCloud: async () => fake.cloud, ownerUid, delayMs: 5, download })
  engines.push(e)
  return e
}
const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms))
const setOnline = (on: boolean) => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(on)
  window.dispatchEvent(new Event(on ? 'online' : 'offline'))
}

afterEach(() => {
  engines.splice(0).forEach((e) => e.stop())
  download.mockReset()
  vi.restoreAllMocks()
})

describe('the first sign-in on a device', () => {
  it('first sign-in on an empty device downloads and never writes the account', async () => {
    const fake = fakeCloud({ data: { [CONAN]: conan(1, 2) } })
    const engine = engineFor(fake)
    await engine.signIn()
    expect(conanTicks()).toEqual(['1', '2'])
    expect(fake.calls.writes).toEqual([])
    expect(engine.view()).toMatchObject({ status: 'saved', user: peter, message: 'Saved to your account' })
    expect(JSON.parse(localStorage.getItem(RECORD)!)).toEqual({ uid: 'peter', dirty: [] })
  })

  it('first sign-in uploads when the account is empty', async () => {
    writeStored(CONAN, conan(1))
    const fake = fakeCloud()
    await engineFor(fake).signIn()
    expect(fake.calls.writes.map(([k]) => k)).toEqual([CONAN])
    expect(Object.keys((fake.store[CONAN] as { watched: object }).watched)).toEqual(['1'])
  })

  it('a conflict asks, and "account" replaces local after saving this browser\'s files', async () => {
    writeStored(CONAN, conan(1, 2))
    const fake = fakeCloud({ data: { [CONAN]: conan(5) } })
    const engine = engineFor(fake)
    await engine.signIn()
    expect(engine.view().status).toBe('ask')
    expect(engine.view().conflict?.keys).toEqual([CONAN])
    expect(localStorage.getItem(RECORD)).toBeNull()

    await engine.choose('account')
    expect(download).toHaveBeenCalledTimes(1)
    expect(download.mock.calls[0][0]).toBe('conan-pace-ticks-2026-12-23.json')
    expect(JSON.parse(download.mock.calls[0][1]).watched).toEqual(['1', '2'])
    expect(conanTicks()).toEqual(['5'])
    expect(fake.calls.writes).toEqual([])
    expect(engine.view().status).toBe('saved')
  })

  it('"browser" uploads after saving the account\'s files', async () => {
    writeStored(CONAN, conan(1, 2))
    const fake = fakeCloud({ data: { [CONAN]: conan(5) } })
    const engine = engineFor(fake)
    await engine.signIn()
    await engine.choose('browser')
    expect(JSON.parse(download.mock.calls[0][1]).watched).toEqual(['5'])
    expect(conanTicks()).toEqual(['1', '2'])
    expect(fake.calls.writes.map(([k]) => k)).toEqual([CONAN])
  })

  it('another account is deleted and signed out with the only-for-Peter message', async () => {
    const fake = fakeCloud({ user: { uid: 'stranger', name: 'Someone' }, data: { [CONAN]: conan(1) } })
    const engine = engineFor(fake)
    await engine.signIn()
    expect(fake.calls).toMatchObject({ deleted: 1, signedOut: 1, reads: 0 })
    expect(engine.view()).toMatchObject({
      status: 'not-owner',
      user: null,
      message: 'This sign-in is only for Peter. Your ticks stay in this browser.',
    })
    expect(localStorage.getItem(RECORD)).toBeNull()
    expect(readStored(CONAN)).toBeNull()
  })

  it('with no owner uid, sign-in shows the uid and syncs nothing', async () => {
    const fake = fakeCloud({ data: { [CONAN]: conan(1) } })
    const engine = engineFor(fake, null)
    await engine.signIn()
    expect(engine.view().status).toBe('setup')
    expect(engine.view().message).toContain('peter')
    expect(fake.calls).toMatchObject({ reads: 0, writes: [] })
    expect(readStored(CONAN)).toBeNull()
  })

  it('popup closed and popup blocked give their messages', async () => {
    const closed = engineFor(fakeCloud({ signInError: { code: 'auth/popup-closed-by-user' } }))
    await closed.signIn()
    expect(closed.view()).toMatchObject({ status: 'off', message: 'Sign-in was closed. Nothing changed.' })

    const blocked = engineFor(fakeCloud({ signInError: { code: 'auth/popup-blocked' } }))
    await blocked.signIn()
    expect(blocked.view()).toMatchObject({
      status: 'off',
      message: 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.',
    })
  })

  it("cloud data with unknown ids is cleaned before it's saved", async () => {
    const fake = fakeCloud({ data: { [ONE_PACE]: { watched: ['romance-dawn-01', 'not-an-episode'] } } })
    await engineFor(fake).signIn()
    expect((readStored(ONE_PACE) as { watched: string[] }).watched).toEqual(['romance-dawn-01'])
  })
})

describe('after signing in', () => {
  it('a tick uploads once after the delay', async () => {
    const fake = fakeCloud()
    const engine = engineFor(fake)
    await engine.signIn()
    writeStored(CONAN, conan(1))
    writeStored(CONAN, conan(1, 2))
    expect(JSON.parse(localStorage.getItem(RECORD)!).dirty).toEqual([CONAN])
    await wait()
    expect(fake.calls.writes).toHaveLength(1)
    expect(Object.keys((fake.store[CONAN] as { watched: object }).watched)).toEqual(['1', '2'])
    expect(JSON.parse(localStorage.getItem(RECORD)!).dirty).toEqual([])
    expect(engine.view().status).toBe('saved')
  })

  it('a cloud change reaches the page without uploading it back', async () => {
    const fake = fakeCloud()
    await engineFor(fake).signIn()
    const seen: string[] = []
    const stop = onStored((key, from) => seen.push(`${key}:${from}`))
    fake.push(CONAN, conan(4))
    await wait()
    stop()
    expect(conanTicks()).toEqual(['4'])
    expect(seen).toEqual([`${CONAN}:cloud`])
    expect(fake.calls.writes).toEqual([])
  })

  it('a cloud change equal to local writes nothing', async () => {
    writeStored(CONAN, conan(4))
    const fake = fakeCloud({ data: { [CONAN]: conan(4) } })
    await engineFor(fake).signIn()
    const seen: string[] = []
    const stop = onStored((key) => seen.push(key))
    fake.push(CONAN, conan(4))
    await wait()
    stop()
    expect(seen).toEqual([])
    expect(fake.calls.writes).toEqual([])
  })

  it('offline keeps the list dirty and sends it when online', async () => {
    const fake = fakeCloud()
    const engine = engineFor(fake)
    await engine.signIn()
    setOnline(false)
    expect(engine.view().status).toBe('offline')
    writeStored(CONAN, conan(1))
    await wait()
    expect(fake.calls.writes).toEqual([])
    expect(JSON.parse(localStorage.getItem(RECORD)!).dirty).toEqual([CONAN])
    setOnline(true)
    await wait()
    expect(fake.calls.writes.map(([k]) => k)).toEqual([CONAN])
    expect(engine.view().status).toBe('saved')
  })

  it('a rejected write shows an error and keeps the list dirty', async () => {
    const fake = fakeCloud({ writeError: { code: 'permission-denied' } })
    const engine = engineFor(fake)
    await engine.signIn()
    writeStored(CONAN, conan(1))
    await wait()
    expect(engine.view()).toMatchObject({
      status: 'error',
      message: "Couldn't save to your account. Your ticks are safe on this device.",
    })
    expect(JSON.parse(localStorage.getItem(RECORD)!).dirty).toEqual([CONAN])
  })

  it('sign-out stops syncing and keeps the ticks', async () => {
    writeStored(CONAN, conan(1))
    const fake = fakeCloud()
    const engine = engineFor(fake)
    await engine.signIn()
    await engine.signOut()
    expect(engine.view()).toMatchObject({ status: 'off', user: null })
    expect(fake.calls.signedOut).toBe(1)
    expect(localStorage.getItem(RECORD)).toBeNull()
    writeStored(CONAN, conan(1, 2))
    fake.push(CONAN, conan(4))
    await wait()
    expect(fake.calls.writes).toHaveLength(1)
    expect(conanTicks()).toEqual(['1', '2'])
  })
})

describe('coming back to a device that synced before', () => {
  it('resume uploads dirty lists left from the last visit', async () => {
    localStorage.setItem(RECORD, JSON.stringify({ uid: 'peter', dirty: [CONAN] }))
    writeStored(CONAN, conan(1, 2))
    const fake = fakeCloud({ current: peter, data: { [CONAN]: conan(1) } })
    const engine = engineFor(fake)
    await engine.start()
    expect(fake.calls.writes.map(([k]) => k)).toEqual([CONAN])
    expect(conanTicks()).toEqual(['1', '2'])
    expect(JSON.parse(localStorage.getItem(RECORD)!).dirty).toEqual([])
    expect(engine.view()).toMatchObject({ status: 'saved', user: peter })
  })

  it('resume with no session clears the record and turns off', async () => {
    localStorage.setItem(RECORD, JSON.stringify({ uid: 'peter', dirty: [] }))
    const engine = engineFor(fakeCloud({ current: null }))
    await engine.start()
    expect(engine.view().status).toBe('off')
    expect(localStorage.getItem(RECORD)).toBeNull()
  })

  it('start does nothing on a device that never signed in', async () => {
    const fake = fakeCloud({ current: peter })
    const loadCloud = vi.fn(async () => fake.cloud)
    const engine = createSyncEngine({ loadCloud, ownerUid: 'peter', delayMs: 5, download })
    engines.push(engine)
    await engine.start()
    expect(loadCloud).not.toHaveBeenCalled()
    expect(engine.view().status).toBe('off')
  })

  it('a failed load shows offline and tries again when back online', async () => {
    localStorage.setItem(RECORD, JSON.stringify({ uid: 'peter', dirty: [] }))
    const fake = fakeCloud({ current: peter })
    const loadCloud = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(fake.cloud)
    const engine = createSyncEngine({ loadCloud, ownerUid: 'peter', delayMs: 5, download })
    engines.push(engine)
    await engine.start()
    expect(engine.view().status).toBe('offline')
    setOnline(true)
    await wait()
    expect(engine.view().status).toBe('saved')
  })
})
