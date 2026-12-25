import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeStore } from '../../projects/__tests__/fakeStore'

import { onStored, readStored, writeStored } from '../../shared/storage'
import type { Cloud, CloudUser, Stored } from '../cloud'
import { createSyncEngine, type SyncEngine } from '../engine'
import type { ListKey } from '../lists'

// Marvel Pace hides titles that aren't out yet, so fix today's date before the list is built.
vi.hoisted(() => vi.setSystemTime(new Date('2026-12-23T12:00:00')))

const CONAN = 'conan-pace-v1'
const ONE_PACE = 'onepace-log-v1'
const RECORD = 'watch-lists-sync-v1'
const peter: CloudUser = { uid: 'peter', name: 'Peter Mina' }
const conan = (...eps: number[]) => ({ watched: Object.fromEntries(eps.map((e) => [String(e), true])) })
const ticks = (v: unknown) => Object.keys((v as { watched?: object } | null | undefined)?.watched ?? {}).sort()
const conanTicks = () => ticks(readStored(CONAN))
const signedInBefore = (bases: Partial<Record<ListKey, Stored>> = {}) => {
  localStorage.setItem(RECORD, JSON.stringify({ uid: 'peter', name: 'Peter Mina' }))
  for (const [k, b] of Object.entries(bases))
    localStorage.setItem(`${RECORD}:${k}`, JSON.stringify({ uid: 'peter', ...b }))
}
const baseOf = (key: ListKey) => {
  const b = JSON.parse(localStorage.getItem(`${RECORD}:${key}`) ?? 'null') as (Stored & { uid: string }) | null
  return b && { rev: b.rev, data: b.data }
}

interface FakeOptions {
  /** What the account has, each list at version 1 unless `revs` says otherwise. */
  data?: Partial<Record<ListKey, unknown>>
  revs?: Partial<Record<ListKey, number>>
  user?: CloudUser
  isNew?: boolean
  current?: CloudUser | null
  signInError?: unknown
}

/**
 * An account in memory, working like the server: every update reads the newest copy, and if
 * another device writes in between (`between`), it works it out again. Every listener hears
 * every change, this device's own too, a moment after the write.
 */
function fakeCloud(o: FakeOptions = {}) {
  const store = new Map<ListKey, Stored>(
    Object.entries(o.data ?? {}).map(([k, data]) => [k as ListKey, { rev: o.revs?.[k as ListKey] ?? 1, data }]),
  )
  const calls = { writes: [] as [ListKey, unknown][], deleted: 0, signedOut: 0, updates: 0 }
  const state = {
    offline: false,
    /** The write lands, but its answer never comes back (the tab closed). */
    lostAnswer: false,
    /** The write never leaves (the tab closed first). */
    neverSent: false,
    writeError: null as unknown,
    between: null as (() => void) | null,
  }
  let signedIn: CloudUser | null = o.current ?? null
  const watchers = new Set<(key: ListKey, s: Stored) => void>()
  /** Listeners get the copy as it was at that write, in order, even if newer ones came since. */
  const tell = (key: ListKey) => {
    const copy = structuredClone(store.get(key)!)
    setTimeout(() => watchers.forEach((fn) => fn(key, structuredClone(copy))), 0)
  }
  const cloud: Cloud = {
    currentUser: async () => signedIn,
    signIn: async () => {
      if (o.signInError) throw o.signInError
      signedIn = o.user ?? peter
      return { user: signedIn, isNew: o.isNew ?? false }
    },
    signOut: async () => {
      calls.signedOut++
      signedIn = null
    },
    deleteUser: async () => {
      calls.deleted++
    },
    update: async (_uid, key, next) => {
      calls.updates++
      await Promise.resolve()
      if (state.offline) throw { code: 'unavailable' }
      if (state.neverSent) return new Promise<never>(() => {})
      for (;;) {
        const current = store.get(key)
        const value = next(current && structuredClone(current))
        const between = state.between
        state.between = null
        between?.()
        if (store.get(key) !== current) continue // someone wrote in between: work it out again
        if (value === undefined) return current && structuredClone(current)
        if (state.writeError) throw state.writeError
        const written = { rev: (current?.rev ?? 0) + 1, data: structuredClone(value) }
        store.set(key, written)
        calls.writes.push([key, value])
        if (state.lostAnswer) return new Promise<never>(() => {}) // and the tab is gone before the echo
        tell(key)
        return structuredClone(written)
      }
    },
    watch: (_uid, onChange) => {
      watchers.add(onChange)
      return () => watchers.delete(onChange)
    },
    stories: fakeStore().store,
  }
  /** A change made on another device. */
  const push = (key: ListKey, data: unknown) => {
    store.set(key, { rev: (store.get(key)?.rev ?? 0) + 1, data })
    tell(key)
  }
  const account = (key: ListKey) => store.get(key)?.data
  return { cloud, store, calls, state, push, account }
}

const engines: SyncEngine[] = []
function engineFor(fake: ReturnType<typeof fakeCloud>, ownerUid: string | null = 'peter') {
  const e = createSyncEngine({ loadCloud: async () => fake.cloud, ownerUid, delayMs: 5, retryMs: 40 })
  engines.push(e)
  return e
}
const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms))
const setOnline = (on: boolean) => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(on)
  window.dispatchEvent(new Event(on ? 'online' : 'offline'))
}
/** Another tab of the site changing storage: the browser tells this tab with a storage event. */
const fromOtherTab = (key: string, value: unknown) => {
  if (value === null) localStorage.removeItem(key)
  else localStorage.setItem(key, JSON.stringify(value))
  window.dispatchEvent(new StorageEvent('storage', { key, newValue: value === null ? null : JSON.stringify(value) }))
}

afterEach(() => {
  engines.splice(0).forEach((e) => e.stop())
  vi.restoreAllMocks()
})

describe('the first sign-in on a device', () => {
  it('an empty device takes the account and never writes to it', async () => {
    const fake = fakeCloud({ data: { [CONAN]: conan(1, 2) } })
    const engine = engineFor(fake)
    await engine.signIn()
    expect(conanTicks()).toEqual(['1', '2'])
    expect(fake.calls.writes).toEqual([])
    expect(engine.view()).toMatchObject({ status: 'saved', user: peter, message: 'Saved to your account' })
    expect(JSON.parse(localStorage.getItem(RECORD)!)).toEqual({ uid: 'peter', name: 'Peter Mina' })
    expect(baseOf(CONAN)).toMatchObject({ rev: 1 })
  })

  it("a new account takes this device's ticks", async () => {
    writeStored(CONAN, conan(1))
    const fake = fakeCloud()
    await engineFor(fake).signIn()
    expect(fake.calls.writes.map(([k]) => k)).toEqual([CONAN])
    expect(ticks(fake.account(CONAN))).toEqual(['1'])
  })

  it('different ticks on both sides: both are kept on both sides, with no question and no files', async () => {
    writeStored(CONAN, conan(1, 2))
    const fake = fakeCloud({ data: { [CONAN]: conan(5) } })
    const engine = engineFor(fake)
    await engine.signIn()
    expect(conanTicks()).toEqual(['1', '2', '5'])
    expect(ticks(fake.account(CONAN))).toEqual(['1', '2', '5'])
    expect(engine.view().status).toBe('saved')
  })

  it("can't reach the account: nothing changes here or there, and it tries again by itself", async () => {
    writeStored(CONAN, conan(1, 2))
    const fake = fakeCloud({ data: { [CONAN]: conan(4, 5, 7) } })
    fake.state.offline = true
    const engine = engineFor(fake)
    await engine.signIn()
    expect(engine.view()).toMatchObject({ status: 'offline', user: peter })
    expect(conanTicks()).toEqual(['1', '2'])
    expect(fake.calls.writes).toEqual([])
    expect(ticks(fake.account(CONAN))).toEqual(['4', '5', '7'])

    fake.state.offline = false
    await wait(100) // no "online" event: the browser never noticed it was offline
    expect(conanTicks()).toEqual(['1', '2', '4', '5', '7'])
    expect(ticks(fake.account(CONAN))).toEqual(['1', '2', '4', '5', '7'])
    expect(engine.view().status).toBe('saved')
  })

  it("cloud data with unknown ids is cleaned before it's saved", async () => {
    const fake = fakeCloud({ data: { [ONE_PACE]: { watched: ['romance-dawn-01', 'not-an-episode'] } } })
    await engineFor(fake).signIn()
    expect((readStored(ONE_PACE) as { watched: string[] }).watched).toEqual(['romance-dawn-01'])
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

  it('with no owner uid, sign-in shows the uid and syncs nothing', async () => {
    const fake = fakeCloud({ data: { [CONAN]: conan(1) } })
    const engine = engineFor(fake, null)
    await engine.signIn()
    expect(engine.view().status).toBe('setup')
    expect(engine.view().message).toContain('peter')
    expect(fake.calls.updates).toBe(0)
    expect(readStored(CONAN)).toBeNull()
  })
})

describe('only Peter', () => {
  it("a new account that isn't Peter's is deleted and signed out", async () => {
    const fake = fakeCloud({ user: { uid: 'stranger', name: 'Someone' }, isNew: true, data: { [CONAN]: conan(1) } })
    const engine = engineFor(fake)
    await engine.signIn()
    expect(fake.calls).toMatchObject({ deleted: 1, signedOut: 1, updates: 0 })
    expect(engine.view()).toMatchObject({
      status: 'not-owner',
      user: null,
      message: 'This sign-in is only for Peter. Your ticks stay in this browser.',
    })
    expect(localStorage.getItem(RECORD)).toBeNull()
    expect(readStored(CONAN)).toBeNull()
  })

  it('an account that already existed is never deleted, even when the owner id is wrong', async () => {
    const fake = fakeCloud({ user: peter, isNew: false })
    const engine = engineFor(fake, 'peter-with-a-typo')
    await engine.signIn()
    expect(fake.calls).toMatchObject({ deleted: 0, signedOut: 1, updates: 0 })
    expect(engine.view().status).toBe('not-owner')
  })
})

describe('after signing in', () => {
  it('a tick is sent once after the pause, and remembered as agreed only when the account has it', async () => {
    const fake = fakeCloud()
    const engine = engineFor(fake)
    await engine.signIn()
    writeStored(CONAN, conan(1))
    writeStored(CONAN, conan(1, 2))
    expect(engine.view().status).toBe('saving')
    await wait()
    expect(fake.calls.writes).toHaveLength(1)
    expect(ticks(fake.account(CONAN))).toEqual(['1', '2'])
    expect(baseOf(CONAN)).toMatchObject({ rev: 1 })
    expect(engine.view().status).toBe('saved')
  })

  it('a change from another device reaches the page and is not sent back', async () => {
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

  it('a change from another device and a tick here not sent yet are both kept', async () => {
    const fake = fakeCloud({ data: { [CONAN]: conan(1) } })
    await engineFor(fake).signIn()
    writeStored(CONAN, conan(1, 2)) // waiting for the pause
    fake.push(CONAN, conan(1, 4))
    await wait()
    expect(conanTicks()).toEqual(['1', '2', '4'])
    // the account gets it after the pause, a little later on a busy computer
    await vi.waitFor(() => expect(ticks(fake.account(CONAN))).toEqual(['1', '2', '4']))
  })

  it('another device writing while this one sends: both kept', async () => {
    const fake = fakeCloud({ data: { [CONAN]: conan(1) } })
    await engineFor(fake).signIn()
    fake.state.between = () => fake.push(CONAN, conan(1, 7))
    writeStored(CONAN, conan(1, 2))
    await wait()
    expect(ticks(fake.account(CONAN))).toEqual(['1', '2', '7'])
    expect(conanTicks()).toEqual(['1', '2', '7'])
  })

  it('an older copy arriving after a newer one never takes a tick away, even for a moment', async () => {
    const fake = fakeCloud({ data: { [CONAN]: conan(1) } })
    await engineFor(fake).signIn()
    fake.state.between = () => fake.push(CONAN, conan(1, 7)) // its copy reaches this device after ours
    const seen: string[][] = []
    const stop = onStored((key, from) => {
      if (key === CONAN && from === 'cloud') seen.push(conanTicks())
    })
    writeStored(CONAN, conan(1, 2))
    await wait()
    stop()
    expect(seen.length).toBeGreaterThan(0)
    expect(seen.filter((t) => !t.includes('2'))).toEqual([])
  })

  it('an untick here is sent as an untick', async () => {
    const fake = fakeCloud({ data: { [CONAN]: conan(1, 2) } })
    await engineFor(fake).signIn()
    writeStored(CONAN, conan(1))
    await wait()
    expect(ticks(fake.account(CONAN))).toEqual(['1'])
  })

  it("offline: the tick waits, then goes when it's back", async () => {
    const fake = fakeCloud()
    const engine = engineFor(fake)
    await engine.signIn()
    setOnline(false)
    fake.state.offline = true
    expect(engine.view().status).toBe('offline')
    writeStored(CONAN, conan(1))
    await wait()
    expect(fake.calls.writes).toEqual([])
    fake.state.offline = false
    setOnline(true)
    await wait()
    expect(ticks(fake.account(CONAN))).toEqual(['1'])
    expect(engine.view().status).toBe('saved')
  })

  it("back online with nothing waiting: it doesn't go on saying offline", async () => {
    const engine = engineFor(fakeCloud())
    await engine.signIn()
    setOnline(false)
    expect(engine.view().status).toBe('offline')
    setOnline(true)
    await wait()
    expect(engine.view().status).toBe('saved')
  })

  it('a clash the account gave up on is tried again later, not shown as refused', async () => {
    const fake = fakeCloud()
    const engine = engineFor(fake)
    await engine.signIn()
    fake.state.writeError = { code: 'failed-precondition' }
    writeStored(CONAN, conan(1))
    await wait()
    expect(engine.view().status).toBe('offline')
    fake.state.writeError = null
    await wait(100)
    expect(ticks(fake.account(CONAN))).toEqual(['1'])
    expect(engine.view().status).toBe('saved')
  })

  it('a refused save shows an error and keeps the tick here', async () => {
    const fake = fakeCloud()
    const engine = engineFor(fake)
    await engine.signIn()
    fake.state.writeError = { code: 'permission-denied' }
    writeStored(CONAN, conan(1))
    await wait()
    expect(engine.view()).toMatchObject({
      status: 'error',
      message: "Couldn't save to your account. Your ticks are safe on this device.",
    })
    expect(conanTicks()).toEqual(['1'])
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

  it('signing in again on this device: an untick made elsewhere meanwhile stays unticked', async () => {
    const fake = fakeCloud({ data: { [CONAN]: conan(1, 2) } })
    const engine = engineFor(fake)
    await engine.signIn()
    await engine.signOut()
    fake.push(CONAN, conan(1)) // unticked 2 on the phone
    writeStored(CONAN, conan(1, 2, 4)) // ticked 4 here, signed out
    await engine.signIn()
    expect(conanTicks()).toEqual(['1', '4'])
    expect(ticks(fake.account(CONAN))).toEqual(['1', '4'])
  })

  it("another account's agreed copies are never used", async () => {
    signedInBefore({ [CONAN]: { rev: 1, data: conan(1, 2) } })
    localStorage.setItem(`${RECORD}:${CONAN}`, JSON.stringify({ uid: 'someone-else', rev: 1, data: conan(1, 2) }))
    localStorage.removeItem(RECORD)
    writeStored(CONAN, conan(1, 2))
    const fake = fakeCloud({ data: { [CONAN]: conan(1) }, revs: { [CONAN]: 2 } })
    await engineFor(fake).signIn()
    expect(conanTicks()).toEqual(['1', '2']) // first sign-in for this account: both sides kept
  })

  it('leaving the page sends what is waiting at once', async () => {
    const fake = fakeCloud()
    const engine = createSyncEngine({ loadCloud: async () => fake.cloud, ownerUid: 'peter', delayMs: 10_000 })
    engines.push(engine)
    await engine.signIn()
    writeStored(CONAN, conan(1))
    window.dispatchEvent(new Event('pagehide'))
    await wait()
    expect(ticks(fake.account(CONAN))).toEqual(['1'])
  })
})

describe('coming back to a device that synced before', () => {
  it("can't reach the account: nothing changes here or there", async () => {
    signedInBefore({ [CONAN]: { rev: 1, data: conan(1, 2) } })
    writeStored(CONAN, conan(1, 2))
    const fake = fakeCloud({ current: peter, data: { [CONAN]: conan(1, 2, 4, 5) }, revs: { [CONAN]: 3 } })
    fake.state.offline = true
    const engine = engineFor(fake)
    await engine.start()
    expect(engine.view()).toMatchObject({ status: 'offline', user: peter })
    expect(conanTicks()).toEqual(['1', '2'])
    expect(fake.calls.writes).toEqual([])
    expect(baseOf(CONAN)).toEqual({ rev: 1, data: conan(1, 2) })
  })

  it("can't reach the account, nothing changed here: once it's back, the newer ticks come down", async () => {
    signedInBefore({ [CONAN]: { rev: 1, data: conan(1) } })
    writeStored(CONAN, conan(1))
    const fake = fakeCloud({ current: peter, data: { [CONAN]: conan(1, 2) }, revs: { [CONAN]: 2 } })
    fake.state.offline = true
    const engine = engineFor(fake)
    await engine.start()
    fake.state.offline = false
    await wait(100) // no "online" event
    expect(conanTicks()).toEqual(['1', '2'])
    expect(engine.view().status).toBe('saved')
  })

  it('a tick left unsent last time joins the newer ticks from another device', async () => {
    signedInBefore({ [CONAN]: { rev: 1, data: conan(1, 2) } })
    writeStored(CONAN, conan(1, 2, 7))
    const fake = fakeCloud({ current: peter, data: { [CONAN]: conan(1, 2, 4, 5) }, revs: { [CONAN]: 3 } })
    await engineFor(fake).start()
    expect(conanTicks()).toEqual(['1', '2', '4', '5', '7'])
    expect(ticks(fake.account(CONAN))).toEqual(['1', '2', '4', '5', '7'])
  })

  it('nothing changed here: the newer ticks come down and nothing is sent', async () => {
    signedInBefore({ [CONAN]: { rev: 1, data: conan(1) } })
    writeStored(CONAN, conan(1))
    const fake = fakeCloud({ current: peter, data: { [CONAN]: conan(1, 2) }, revs: { [CONAN]: 2 } })
    await engineFor(fake).start()
    expect(conanTicks()).toEqual(['1', '2'])
    expect(fake.calls.writes).toEqual([])
  })

  it('the tab closed before the account answered, but the write landed: nothing lost or doubled', async () => {
    const fake = fakeCloud()
    const first = engineFor(fake)
    await first.signIn()
    fake.state.lostAnswer = true
    writeStored(CONAN, conan(1))
    await wait()
    first.stop()
    expect(baseOf(CONAN)?.rev ?? 0).toBe(0) // never told it landed

    fake.state.lostAnswer = false
    await engineFor(fake).start()
    expect(conanTicks()).toEqual(['1'])
    expect(ticks(fake.account(CONAN))).toEqual(['1'])
    expect(fake.calls.writes).toHaveLength(1)
  })

  it('the tab closed before the write left: it goes next time', async () => {
    const fake = fakeCloud()
    const first = engineFor(fake)
    await first.signIn()
    fake.state.neverSent = true
    writeStored(CONAN, conan(1))
    await wait()
    first.stop()

    fake.state.neverSent = false
    await engineFor(fake).start()
    expect(ticks(fake.account(CONAN))).toEqual(['1'])
  })

  it('signed out somewhere else: forgets the account here and keeps the ticks', async () => {
    signedInBefore({ [CONAN]: { rev: 1, data: conan(1) } })
    writeStored(CONAN, conan(1))
    const engine = engineFor(fakeCloud({ current: null }))
    await engine.start()
    expect(engine.view().status).toBe('off')
    expect(localStorage.getItem(RECORD)).toBeNull()
    expect(conanTicks()).toEqual(['1'])
  })

  it('start does nothing on a device that never signed in', async () => {
    const fake = fakeCloud({ current: peter })
    const loadCloud = vi.fn(async () => fake.cloud)
    const engine = createSyncEngine({ loadCloud, ownerUid: 'peter', delayMs: 5 })
    engines.push(engine)
    await engine.start()
    expect(loadCloud).not.toHaveBeenCalled()
    expect(engine.view().status).toBe('off')
  })

  it("the sign-in code can't load: offline, then it tries again by itself", async () => {
    signedInBefore()
    const fake = fakeCloud({ current: peter })
    const loadCloud = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(fake.cloud)
    const engine = createSyncEngine({ loadCloud, ownerUid: 'peter', delayMs: 5, retryMs: 40 })
    engines.push(engine)
    await engine.start()
    expect(engine.view()).toMatchObject({ status: 'offline', user: peter })
    await wait(100)
    expect(engine.view().status).toBe('saved')
  })
})

describe('what a Clear would do to the account', () => {
  it('signed out after syncing: the account is cleared at the next sign-in, and it says so', async () => {
    const fake = fakeCloud({ data: { [CONAN]: conan(1, 2) } })
    const engine = engineFor(fake)
    await engine.signIn()
    expect(engine.clearReaches(CONAN)).toBe('now')
    await engine.signOut()
    expect(engine.clearReaches(CONAN)).toBe('next-sign-in')
    writeStored(CONAN, conan())
    await wait()
    expect(ticks(fake.account(CONAN))).toEqual(['1', '2']) // not yet
    await engine.signIn()
    expect(ticks(fake.account(CONAN))).toEqual([])
  })

  it('still connecting: the account is cleared once connected, and it says so', async () => {
    signedInBefore({ [CONAN]: { rev: 1, data: conan(1, 2) } })
    writeStored(CONAN, conan(1, 2))
    const fake = fakeCloud({ current: peter, data: { [CONAN]: conan(1, 2) } })
    let connect = () => {}
    const loadCloud = () => new Promise<Cloud>((resolve) => (connect = () => resolve(fake.cloud)))
    const engine = createSyncEngine({ loadCloud, ownerUid: 'peter', delayMs: 5, retryMs: 40 })
    engines.push(engine)
    const started = engine.start()
    expect(engine.view().status).toBe('starting')
    expect(engine.clearReaches(CONAN)).toBe('now')
    writeStored(CONAN, conan())
    connect()
    await started
    expect(ticks(fake.account(CONAN))).toEqual([])
  })

  it("ticks this browser never shared: a Clear leaves the account's alone, and it says nothing", async () => {
    writeStored(CONAN, conan(1, 2))
    const fake = fakeCloud({ data: { [CONAN]: conan(1, 2) } })
    const engine = engineFor(fake)
    expect(engine.clearReaches(CONAN)).toBeNull()
    writeStored(CONAN, conan())
    await engine.signIn()
    expect(ticks(fake.account(CONAN))).toEqual(['1', '2'])
  })

  it('signed out, but the account has no ticks on this list: it says nothing', async () => {
    const engine = engineFor(fakeCloud({ data: { [CONAN]: conan(1) } }))
    await engine.signIn()
    await engine.signOut()
    expect(engine.clearReaches(ONE_PACE)).toBeNull()
  })

  it("another account's agreed copy doesn't count", () => {
    localStorage.setItem(`${RECORD}:${CONAN}`, JSON.stringify({ uid: 'someone-else', rev: 1, data: conan(1) }))
    expect(engineFor(fakeCloud()).clearReaches(CONAN)).toBeNull()
  })
})

describe('more than one tab', () => {
  it("another tab's older copy coming back from the account never rolls back a newer tick", async () => {
    const fake = fakeCloud()
    await engineFor(fake).signIn()
    // the other tab ticked 1 and 2 (this tab only sees the storage change), and its send of tick 1 comes back
    fromOtherTab(CONAN, conan(1, 2))
    fake.push(CONAN, conan(1))
    await vi.waitFor(() => expect(ticks(fake.account(CONAN))).toEqual(['1', '2']))
    await wait()
    expect(conanTicks()).toEqual(['1', '2'])
    expect(ticks(fake.account(CONAN))).toEqual(['1', '2'])
  })

  it('signing in in another tab starts syncing here too', async () => {
    const fake = fakeCloud({ current: null, data: { [CONAN]: conan(4) } })
    const engine = engineFor(fake)
    await engine.start()
    expect(engine.view().status).toBe('off')
    await fake.cloud.signIn() // the other tab's sign-in (the session is shared)
    fromOtherTab(RECORD, { uid: 'peter', name: 'Peter Mina' })
    await wait()
    expect(engine.view()).toMatchObject({ status: 'saved', user: peter })
    expect(conanTicks()).toEqual(['4'])
  })

  it("a tab that hasn't caught up with another tab's sign-in leaves it alone", async () => {
    const fake = fakeCloud({ current: null })
    const engine = engineFor(fake)
    fromOtherTab(RECORD, { uid: 'peter', name: 'Peter Mina' }) // this tab's sign-in service doesn't know yet
    await wait()
    expect(JSON.parse(localStorage.getItem(RECORD)!)).toEqual({ uid: 'peter', name: 'Peter Mina' })
    expect(engine.view().status).toBe('off')
  })

  it('signing out in another tab stops syncing here', async () => {
    const fake = fakeCloud()
    const engine = engineFor(fake)
    await engine.signIn()
    fromOtherTab(RECORD, null)
    await wait()
    expect(engine.view()).toMatchObject({ status: 'off', user: null })
    fake.push(CONAN, conan(4))
    await wait()
    expect(readStored(CONAN)).toBeNull()
  })

  it('signing out in another tab is seen here while still connecting', async () => {
    signedInBefore()
    let answer: (c: Cloud) => void = () => {}
    const engine = createSyncEngine({ ownerUid: 'peter', loadCloud: () => new Promise((ok) => (answer = ok)) })
    engines.push(engine)
    void engine.start()
    expect(engine.view()).toMatchObject({ status: 'starting', user: { uid: 'peter' } })
    fromOtherTab(RECORD, null)
    expect(engine.view()).toMatchObject({ status: 'off', user: null })
    answer(fakeCloud({ current: peter }).cloud)
    await wait()
    expect(engine.view()).toMatchObject({ status: 'off', user: null })
  })

  it('signing out in another tab is seen here while the account is out of reach', async () => {
    signedInBefore()
    const engine = createSyncEngine({ ownerUid: 'peter', loadCloud: () => Promise.reject(new Error('offline')) })
    engines.push(engine)
    await engine.start()
    expect(engine.view()).toMatchObject({ status: 'offline', user: { uid: 'peter' } })
    fromOtherTab(RECORD, null)
    expect(engine.view()).toMatchObject({ status: 'off', user: null })
  })

  it('Sign out works at once, also while still connecting', async () => {
    signedInBefore()
    let answer: (c: Cloud) => void = () => {}
    const engine = createSyncEngine({ ownerUid: 'peter', loadCloud: () => new Promise((ok) => (answer = ok)) })
    engines.push(engine)
    void engine.start()
    void engine.signOut()
    expect(engine.view()).toMatchObject({ status: 'off', user: null })
    expect(localStorage.getItem(RECORD)).toBeNull()
    const fake = fakeCloud({ current: peter })
    answer(fake.cloud)
    await wait()
    expect(engine.view()).toMatchObject({ status: 'off', user: null })
    expect(fake.calls.signedOut).toBe(1)
  })

  it('signed out in another tab, and then the account is out of reach: it stays signed out', async () => {
    signedInBefore()
    let fail: (e: Error) => void = () => {}
    const engine = createSyncEngine({ ownerUid: 'peter', loadCloud: () => new Promise((_, no) => (fail = no)) })
    engines.push(engine)
    void engine.start()
    fromOtherTab(RECORD, null)
    fail(new Error('offline'))
    await wait()
    expect(engine.view()).toMatchObject({ status: 'off', user: null, message: '' })
  })
})

describe('the account, for what is not a list (my stories)', () => {
  const heard = (engine: SyncEngine) => {
    const seen: boolean[] = []
    engine.subscribe(() => seen.push(engine.account() !== null))
    return seen
  }

  it('is there once signed in, stays the same one, and goes at the click on Sign out', async () => {
    const fake = fakeCloud()
    const engine = engineFor(fake)
    expect(engine.account()).toBeNull()
    await engine.signIn()
    const account = engine.account()
    expect(account).toEqual({ cloud: fake.cloud, uid: 'peter' })
    expect(engine.account()).toBe(account)
    const seen = heard(engine)
    void engine.signOut()
    expect(engine.account()).toBeNull()
    expect(seen).toEqual([false]) // and the page was told
  })

  it('goes when I sign out in another tab', async () => {
    const engine = engineFor(fakeCloud())
    await engine.signIn()
    const seen = heard(engine)
    fromOtherTab(RECORD, null)
    expect(engine.account()).toBeNull()
    expect(seen).toEqual([false])
  })

  it("is never there for somebody else's sign-in", async () => {
    const engine = engineFor(fakeCloud({ user: { uid: 'else', name: 'Somebody' } }))
    const seen = heard(engine)
    await engine.signIn()
    expect(engine.account()).toBeNull()
    expect(seen).not.toContain(true)
  })
})
