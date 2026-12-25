// Keeps the lists in this browser in step with Peter's account.
// localStorage stays what every page reads: this only copies it to and from the account.
//
// For each list it remembers the copy both sides last agreed on, with the account's rev. A change on
// either side is then plain to see, ticks from both sides are kept, and an old copy is never taken
// for a new one. Nothing is ever decided from a copy the server didn't just give: when the account
// can't be reached, nothing changes on either side, and it tries again later.

import { onStored, readStored, writeStored } from '../shared/storage'
import { errorCode, type Cloud, type CloudUser, type Stored } from './cloud'
import { isListKey, LIST_KEYS, SYNCED, type ListKey } from './lists'
import { reconcile, sameList } from './plan'

export type SyncStatus = 'off' | 'starting' | 'saving' | 'saved' | 'offline' | 'setup' | 'not-owner' | 'error'

export interface SyncView {
  status: SyncStatus
  user: CloudUser | null
  message: string
}

export type ClearReaches = 'now' | 'next-sign-in' | null

export interface SyncEngine {
  view(): SyncView
  subscribe(fn: () => void): () => void
  /** On page load: carries on syncing if this browser was signed in before. */
  start(): Promise<void>
  /** Starts loading the sign-in code early, so the sign-in window opens at once. */
  preload(): void
  signIn(): Promise<void>
  signOut(): Promise<void>
  /**
   * What clearing this list here does to the account's ticks: clears them too (now), clears them
   * at the next sign-in, or nothing (null). A list keeps its agreed copy after signing out, so a
   * Clear made then counts as unticking everything.
   */
  clearReaches(key: ListKey): ClearReaches
  /** The open account, for what isn't a list. The same object until I sign out, and null from that moment. */
  account(): Account | null
  stop(): void
}

export interface Account {
  cloud: Cloud
  uid: string
}

export interface EngineOptions {
  loadCloud: () => Promise<Cloud>
  /** Only this account may sync. Without it, signing in only shows the account id (setup). */
  ownerUid: string | null
  delayMs?: number
  /** How long to wait before trying again when the account couldn't be reached. */
  retryMs?: number
}

export const MESSAGES = {
  starting: 'Connecting to your account…',
  saving: 'Saving…',
  saved: 'Saved to your account',
  offline: "Offline. Your ticks are saved on this device and will go to your account when you're back online.",
  notOwner: 'This sign-in is only for Peter. Your ticks stay in this browser.',
  closed: 'Sign-in was closed. Nothing changed.',
  blocked: 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.',
  signInFailed: "Sign-in didn't work. Nothing changed.",
  noService: "Couldn't reach the sign-in page. Check your connection and try again.",
  writeFailed: "Couldn't save to your account. Your ticks are safe on this device.",
  watchFailed: 'Lost the link to your account. Reload the page to try again.',
  setup: (uid: string) => `Signed in, but syncing isn't switched on yet. Your account id is ${uid}.`,
}

/**
 * Which account this browser syncs with. Each list's agreed copy is kept next to it, tagged with
 * the account, and stays after signing out: signing in again then still knows what was agreed,
 * so an untick made elsewhere meanwhile stays unticked.
 */
const RECORD_KEY = 'watch-lists-sync-v1'
const baseKey = (key: ListKey) => `${RECORD_KEY}:${key}`
interface SyncRecord {
  uid: string
  name: string
}

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null // broken or blocked: as if it was never there
  }
}

function keep(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // blocked (private mode): sync still works until the page closes
  }
}

function readRecord(): SyncRecord | null {
  const r = readJson(RECORD_KEY) as Partial<SyncRecord> | null
  return r && typeof r.uid === 'string' && r.uid ? { uid: r.uid, name: typeof r.name === 'string' ? r.name : '' } : null
}

const saveRecord = (r: SyncRecord | null) => keep(RECORD_KEY, r)

/** The copy of a list this account and this browser last agreed on (another account's never counts). */
function readBase(uid: string, key: ListKey): Stored | undefined {
  const b = readJson(baseKey(key)) as Partial<Stored & { uid: string }> | null
  return b && b.uid === uid && Number.isInteger(b.rev) && (b.rev as number) >= 0
    ? { rev: b.rev as number, data: b.data }
    : undefined
}

const saveBase = (uid: string, key: ListKey, s: Stored) => keep(baseKey(key), { uid, rev: s.rev, data: s.data })

/** Changed here and not agreed with the account yet. */
const unsent = (uid: string, key: ListKey) => {
  const base = readBase(uid, key)
  return !base || !sameList(key, readStored(key), base.data)
}

/**
 * The only answers that mean "the account said no". Anything else (offline, a clash the account
 * gave up on after its own retries, an error nobody expected) is tried again later.
 */
const REFUSED = new Set(['permission-denied', 'unauthenticated', 'invalid-argument'])

function signInMessage(e: unknown) {
  const code = errorCode(e)
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return MESSAGES.closed
  if (code === 'auth/popup-blocked') return MESSAGES.blocked
  return MESSAGES.signInFailed
}

export function createSyncEngine(opts: EngineOptions): SyncEngine {
  const delay = opts.delayMs ?? 800
  const retryDelay = opts.retryMs ?? 30_000
  const online = () => navigator.onLine !== false
  const listeners = new Set<() => void>()
  const timers = new Map<ListKey, ReturnType<typeof setTimeout>>()
  /** Lists the account refused to save. */
  const refused = new Set<ListKey>()
  /** Lists not read from the account yet since syncing started here. */
  const unread = new Set<ListKey>()
  let view: SyncView = { status: 'off', user: null, message: '' }
  let cloudPromise: Promise<Cloud> | null = null
  let running: Account | null = null
  let stopWatch: (() => void) | null = null
  let sending = 0
  /** The last try couldn't reach the account. */
  let away = false
  let watchBroken = false
  let starting = false
  let retry: ReturnType<typeof setTimeout> | null = null

  const set = (patch: Partial<SyncView>) => {
    view = { ...view, ...patch }
    listeners.forEach((fn) => fn())
  }

  function loadCloud(): Promise<Cloud> {
    if (!cloudPromise) {
      cloudPromise = opts.loadCloud()
      cloudPromise.catch(() => {
        cloudPromise = null // try again next time
      })
    }
    return cloudPromise
  }

  /** The status line: offline, saving, error or saved. */
  function settle() {
    if (!running) return
    if (watchBroken) set({ status: 'error', message: MESSAGES.watchFailed })
    else if (!online() || away) set({ status: 'offline', message: MESSAGES.offline })
    else if (sending || timers.size) set({ status: 'saving', message: MESSAGES.saving })
    else if (refused.size) set({ status: 'error', message: MESSAGES.writeFailed })
    else set({ status: 'saved', message: MESSAGES.saved })
  }

  function tryAgainLater() {
    if (retry) return
    retry = setTimeout(() => {
      retry = null
      void (running ? syncWaiting() : resume(false))
    }, retryDelay)
  }

  function cancelRetry() {
    if (retry) clearTimeout(retry)
    retry = null
  }

  /**
   * The account now has `after`. If this device changed the list since `seen` was read,
   * those changes are kept on top and sent next.
   */
  function agree(uid: string, key: ListKey, after: Stored, seen: unknown) {
    const base = readBase(uid, key)
    if (base && after.rev < base.rev) return // a newer copy from the account was already taken in
    const agreed = SYNCED[key].normalize(after.data)
    const step = reconcile(key, seen, readStored(key), agreed)
    if (step.setLocal !== undefined) writeStored(key, step.setLocal, 'cloud')
    saveBase(uid, key, { rev: after.rev, data: agreed })
    if (step.send !== undefined) schedule(key)
  }

  /** Reads the account's copy from the server, merges it with this device's, and writes what's new, in one go. */
  async function syncKey(key: ListKey) {
    const run = running
    if (!run) return
    if (!online()) return settle()
    let seen: unknown = null
    sending++
    settle()
    try {
      const after = await run.cloud.update(run.uid, key, (current) => {
        seen = readStored(key)
        return reconcile(key, readBase(run.uid, key)?.data, seen, current?.data).send
      })
      if (running !== run) return // signed out meanwhile
      agree(run.uid, key, after ?? { rev: 0, data: undefined }, seen)
      unread.delete(key)
      refused.delete(key)
      away = false
    } catch (e) {
      if (running !== run) return
      if (online() && REFUSED.has(errorCode(e))) refused.add(key)
      else {
        away = true
        tryAgainLater()
      }
    } finally {
      sending--
      settle()
    }
  }

  /** Lists changed here, and lists not read from the account yet. */
  const syncWaiting = () =>
    Promise.all(LIST_KEYS.filter((k) => running && (unread.has(k) || unsent(running.uid, k))).map(syncKey))

  function schedule(key: ListKey) {
    clearTimeout(timers.get(key))
    timers.set(
      key,
      setTimeout(() => {
        timers.delete(key)
        void syncKey(key)
      }, delay),
    )
    settle()
  }

  /** A change the server confirmed (from another device, or this one's own write coming back). */
  function fromAccount(key: ListKey, stored: Stored) {
    if (!running) return
    const { uid } = running
    const base = readBase(uid, key)
    if (base && stored.rev <= base.rev) return // already agreed on, or an old copy
    const step = reconcile(key, base?.data, readStored(key), stored.data)
    if (step.setLocal !== undefined) writeStored(key, step.setLocal, 'cloud')
    saveBase(uid, key, { rev: stored.rev, data: SYNCED[key].normalize(stored.data) })
    if (step.send !== undefined) schedule(key)
    settle()
  }

  /** Brings every list into line with the account, then listens for changes from other devices. */
  async function begin(cloud: Cloud, user: CloudUser) {
    const rec = readRecord()
    if (rec?.uid !== user.uid || rec.name !== user.name) saveRecord({ uid: user.uid, name: user.name })
    const run = { cloud, uid: user.uid }
    running = run
    LIST_KEYS.forEach((k) => unread.add(k))
    set({ user })
    await Promise.all(LIST_KEYS.map(syncKey))
    if (running !== run) return
    stopWatch = cloud.watch(user.uid, fromAccount, () => {
      watchBroken = true
      settle()
    })
    settle()
  }

  /** Stops syncing in this tab. */
  function halt() {
    stopWatch?.()
    stopWatch = null
    running = null
    timers.forEach((t) => clearTimeout(t))
    timers.clear()
    cancelRetry()
    refused.clear()
    unread.clear()
    away = false
    watchBroken = false
  }

  async function signIn() {
    if (starting || running || view.status === 'starting') return
    set({ status: 'starting', message: MESSAGES.starting })
    let cloud: Cloud
    let user: CloudUser
    let isNew: boolean
    try {
      cloud = await loadCloud()
    } catch {
      return set({ status: 'off', user: null, message: MESSAGES.noService })
    }
    try {
      ;({ user, isNew } = await cloud.signIn())
    } catch (e) {
      return set({ status: 'off', user: null, message: signInMessage(e) })
    }
    if (!opts.ownerUid) return set({ status: 'setup', user, message: MESSAGES.setup(user.uid) })
    if (user.uid !== opts.ownerUid) {
      // only an account this sign-in just made is removed, never one that was there before
      if (isNew) await cloud.deleteUser().catch(() => {})
      await cloud.signOut().catch(() => {})
      return set({ status: 'not-owner', user: null, message: MESSAGES.notOwner })
    }
    await begin(cloud, user)
  }

  /**
   * Carries on syncing if this browser was signed in. `otherTab`: another tab just signed in. This
   * tab's sign-in service may not know yet, so not finding the user then must not sign that tab out.
   */
  async function resume(otherTab: boolean) {
    const rec = readRecord()
    if (!rec || starting || running) return
    starting = true
    cancelRetry()
    try {
      set({ status: 'starting', user: { uid: rec.uid, name: rec.name }, message: MESSAGES.starting })
      let cloud: Cloud
      let user: CloudUser | null
      try {
        cloud = await loadCloud()
        user = await cloud.currentUser()
      } catch {
        if (!readRecord()) return set({ status: 'off', user: null, message: '' }) // signed out meanwhile
        set({ status: 'offline', message: MESSAGES.offline })
        return tryAgainLater()
      }
      if (!readRecord()) return set({ status: 'off', user: null, message: '' }) // signed out in another tab
      if (!user || user.uid !== rec.uid) {
        if (!otherTab) saveRecord(null)
        return set({ status: 'off', user: null, message: '' })
      }
      await begin(cloud, user)
    } finally {
      starting = false
    }
  }

  async function signOut() {
    // this page first, without waiting: what only the owner may see goes away at the click
    halt()
    saveRecord(null)
    set({ status: 'off', user: null, message: '' })
    const cloud = cloudPromise ? await cloudPromise.catch(() => null) : null
    await cloud?.signOut().catch(() => {})
  }

  function clearReaches(key: ListKey): ClearReaches {
    if (running || readRecord()) return 'now' // signed in: connected, still connecting, or offline
    const agreed = opts.ownerUid ? readBase(opts.ownerUid, key) : undefined
    const list = SYNCED[key]
    return list.hasTicks(list.normalize(agreed?.data)) ? 'next-sign-in' : null
  }

  const stopStored = onStored((key, from) => {
    if (from === 'page' && isListKey(key) && running) schedule(key)
  })
  const start = () => resume(false)
  const onOnline = () => {
    away = false
    void (running ? syncWaiting() : start())
    settle() // also when nothing was waiting
  }
  const onOffline = () => settle()
  /** Leaving the page: send what's waiting now. If it doesn't arrive, it's still unsent next time. */
  const onHide = () => {
    for (const [key, t] of timers) {
      clearTimeout(t)
      timers.delete(key)
      void syncKey(key)
    }
  }
  /** Signing in or out in another tab of the site. */
  const onStorage = (e: StorageEvent) => {
    if (e.key !== RECORD_KEY && e.key !== null) return
    const rec = readRecord()
    if (rec && !running) void resume(true)
    else if (!rec && (running || view.user)) {
      // also while still connecting or offline: a page may be showing what only the owner may see
      halt()
      set({ status: 'off', user: null, message: '' })
    }
  }
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  window.addEventListener('pagehide', onHide)
  window.addEventListener('storage', onStorage)

  return {
    view: () => view,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    start,
    preload: () => void loadCloud().catch(() => {}),
    signIn,
    signOut,
    clearReaches,
    account: () => running,
    stop() {
      stopStored()
      halt()
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('pagehide', onHide)
      window.removeEventListener('storage', onStorage)
    },
  }
}
