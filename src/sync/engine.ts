// Keeps the four lists in this browser in step with Peter's account.
// localStorage stays what every page reads: this only copies it to and from the account.
// The rule that matters most: a device never sends a list before it has read the account.

import { onStored, readStored, writeStored } from '../shared/storage'
import { downloadText } from '../shared/ticksFile'
import { errorCode, type Cloud, type CloudUser } from './cloud'
import { isListKey, LIST_KEYS, SYNCED, type ListKey } from './lists'
import { firstSync, resumeSync, sameList, type Snapshot } from './plan'

export type SyncStatus = 'off' | 'starting' | 'saving' | 'saved' | 'offline' | 'ask' | 'setup' | 'not-owner' | 'error'

/** Both sides of the lists that differ, for "Which ticks should I keep?". */
export interface Conflict {
  keys: ListKey[]
  account: Snapshot
  browser: Snapshot
}

export interface SyncView {
  status: SyncStatus
  user: CloudUser | null
  conflict: Conflict | null
  message: string
}

export interface SyncEngine {
  view(): SyncView
  subscribe(fn: () => void): () => void
  /** On page load: carries on syncing if this browser was signed in before. */
  start(): Promise<void>
  /** Starts loading the sign-in code early, so the sign-in window opens at once. */
  preload(): void
  signIn(): Promise<void>
  signOut(): Promise<void>
  choose(choice: 'account' | 'browser'): Promise<void>
  stop(): void
}

export interface EngineOptions {
  loadCloud: () => Promise<Cloud>
  /** Only this account may sync. Without it, signing in only shows the account id (setup). */
  ownerUid: string | null
  delayMs?: number
  download?: (name: string, text: string) => void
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
  readFailed: "Couldn't read your account. Nothing changed here.",
  writeFailed: "Couldn't save to your account. Your ticks are safe on this device.",
  watchFailed: 'Lost the link to your account. Reload the page to try again.',
  setup: (uid: string) => `Signed in, but syncing isn't switched on yet. Your account id is ${uid}.`,
}

/** Which account this browser syncs with, and which lists changed here but weren't sent yet. */
const RECORD_KEY = 'watch-lists-sync-v1'
interface SyncRecord {
  uid: string
  dirty: ListKey[]
}

function readRecord(): SyncRecord | null {
  try {
    const r = JSON.parse(localStorage.getItem(RECORD_KEY) ?? 'null') as Partial<SyncRecord> | null
    if (r && typeof r.uid === 'string' && r.uid && Array.isArray(r.dirty)) {
      return { uid: r.uid, dirty: r.dirty.filter((k): k is ListKey => typeof k === 'string' && isListKey(k)) }
    }
  } catch {
    // broken or blocked: treat as never signed in
  }
  return null
}

function saveRecord(r: SyncRecord | null) {
  try {
    if (r) localStorage.setItem(RECORD_KEY, JSON.stringify(r))
    else localStorage.removeItem(RECORD_KEY)
  } catch {
    // blocked (private mode): sync still works until the page closes
  }
}

const readLocal = (): Snapshot => Object.fromEntries(LIST_KEYS.map((k) => [k, readStored(k)]))
const pick = (s: Snapshot, keys: ListKey[]): Snapshot => Object.fromEntries(keys.map((k) => [k, s[k]]))

function signInMessage(e: unknown) {
  const code = errorCode(e)
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return MESSAGES.closed
  if (code === 'auth/popup-blocked') return MESSAGES.blocked
  return MESSAGES.signInFailed
}

export function createSyncEngine(opts: EngineOptions): SyncEngine {
  const delay = opts.delayMs ?? 800
  const saveFile = opts.download ?? downloadText
  const online = () => navigator.onLine !== false
  const listeners = new Set<() => void>()
  const timers = new Map<ListKey, ReturnType<typeof setTimeout>>()
  /** Goes up on every change here, so a slow upload doesn't mark a newer change as sent. */
  const versions = new Map<ListKey, number>()
  let view: SyncView = { status: 'off', user: null, conflict: null, message: '' }
  let record = readRecord()
  let cloudPromise: Promise<Cloud> | null = null
  let stopWatch: (() => void) | null = null
  let pending: {
    user: CloudUser
    data: Snapshot
    upload: ListKey[]
    download: ListKey[]
    conflicts: ListKey[]
  } | null = null
  let writing = 0
  let failed = false
  let starting = false

  const set = (patch: Partial<SyncView>) => {
    view = { ...view, ...patch }
    listeners.forEach((fn) => fn())
  }
  const active = () => record !== null && stopWatch !== null

  function loadCloud(): Promise<Cloud> {
    if (!cloudPromise) {
      cloudPromise = opts.loadCloud()
      cloudPromise.catch(() => {
        cloudPromise = null // try again next time
      })
    }
    return cloudPromise
  }

  /** The status line after uploads: offline, saving, error or saved. */
  function settle() {
    if (!active()) return
    if (!online()) set({ status: 'offline', message: MESSAGES.offline })
    else if (writing) set({ status: 'saving', message: MESSAGES.saving })
    else if (failed) set({ status: 'error', message: MESSAGES.writeFailed })
    else set({ status: 'saved', message: MESSAGES.saved })
  }

  function markDirty(key: ListKey) {
    if (!record) return
    versions.set(key, (versions.get(key) ?? 0) + 1)
    if (!record.dirty.includes(key)) {
      record = { ...record, dirty: [...record.dirty, key] }
      saveRecord(record)
    }
  }

  function clearDirty(key: ListKey, version: number) {
    if (!record || (versions.get(key) ?? 0) !== version) return
    record = { ...record, dirty: record.dirty.filter((k) => k !== key) }
    saveRecord(record)
  }

  async function upload(key: ListKey) {
    if (!record || !active()) return
    if (!online()) return settle()
    const cloud = await loadCloud()
    const uid = record.uid
    const version = versions.get(key) ?? 0
    writing++
    settle()
    try {
      await cloud.write(uid, key, SYNCED[key].normalize(readStored(key)))
      clearDirty(key, version)
    } catch {
      failed = true
    } finally {
      writing--
    }
    if (record && !record.dirty.length) failed = false
    settle()
  }

  function schedule(key: ListKey) {
    clearTimeout(timers.get(key))
    timers.set(
      key,
      setTimeout(() => {
        timers.delete(key)
        void upload(key)
      }, delay),
    )
  }

  async function flush() {
    if (!record) return
    await Promise.all(record.dirty.map((k) => upload(k)))
    settle()
  }

  function watch(cloud: Cloud, uid: string) {
    stopWatch?.()
    stopWatch = cloud.watch(
      uid,
      (key, data) => {
        if (!record || record.dirty.includes(key)) return // a change made here wins until it's sent
        if (sameList(key, readStored(key), data)) return
        writeStored(key, SYNCED[key].normalize(data), 'cloud')
      },
      () => set({ status: 'error', message: MESSAGES.watchFailed }),
    )
  }

  /** Downloads first, then remembers the account, then sends what's left. */
  async function begin(cloud: Cloud, user: CloudUser, up: ListKey[], down: ListKey[], data: Snapshot) {
    for (const key of down) writeStored(key, SYNCED[key].normalize(data[key]), 'cloud')
    record = { uid: user.uid, dirty: [...new Set([...(record?.dirty ?? []), ...up])] }
    saveRecord(record)
    set({ user, conflict: null })
    watch(cloud, user.uid)
    await flush()
  }

  async function signIn() {
    if (view.status === 'starting' || active()) return
    set({ status: 'starting', message: MESSAGES.starting, conflict: null })
    let cloud: Cloud
    let user: CloudUser
    try {
      cloud = await loadCloud()
    } catch {
      return set({ status: 'off', message: MESSAGES.noService })
    }
    try {
      user = await cloud.signIn()
    } catch (e) {
      return set({ status: 'off', user: null, message: signInMessage(e) })
    }
    if (!opts.ownerUid) return set({ status: 'setup', user, message: MESSAGES.setup(user.uid) })
    if (user.uid !== opts.ownerUid) {
      await cloud.deleteUser().catch(() => {})
      await cloud.signOut().catch(() => {})
      return set({ status: 'not-owner', user: null, message: MESSAGES.notOwner })
    }
    let data: Snapshot
    try {
      data = await cloud.readAll(user.uid)
    } catch {
      return set({ status: 'error', user, message: MESSAGES.readFailed })
    }
    const plan = firstSync(readLocal(), data)
    if (plan.conflicts.length) {
      pending = { user, data, ...plan }
      const conflict = {
        keys: plan.conflicts,
        account: pick(data, plan.conflicts),
        browser: pick(readLocal(), plan.conflicts),
      }
      return set({ status: 'ask', user, message: '', conflict })
    }
    await begin(cloud, user, plan.upload, plan.download, data)
  }

  async function choose(choice: 'account' | 'browser') {
    if (!pending) return
    const p = pending
    pending = null
    const cloud = await loadCloud()
    const local = readLocal()
    const keepAccount = choice === 'account'
    for (const key of p.conflicts) {
      const f = SYNCED[key].backupFile(keepAccount ? local[key] : p.data[key])
      saveFile(f.name, f.text)
    }
    const up = keepAccount ? p.upload : [...p.upload, ...p.conflicts]
    const down = keepAccount ? [...p.download, ...p.conflicts] : p.download
    await begin(cloud, p.user, up, down, p.data)
  }

  async function start() {
    if (!record || starting || active()) return
    starting = true
    try {
      set({ status: 'starting', message: MESSAGES.starting })
      let cloud: Cloud
      let user: CloudUser | null
      try {
        cloud = await loadCloud()
        user = await cloud.currentUser()
      } catch {
        return set({ status: 'offline', message: MESSAGES.offline })
      }
      if (!record) return
      if (!user || user.uid !== record.uid) {
        record = null
        saveRecord(null)
        return set({ status: 'off', user: null, message: '' })
      }
      let data: Snapshot
      try {
        data = await cloud.readAll(user.uid)
      } catch (e) {
        const away = !online() || errorCode(e) === 'unavailable'
        return set({ status: away ? 'offline' : 'error', user, message: away ? MESSAGES.offline : MESSAGES.readFailed })
      }
      if (!record) return
      const plan = resumeSync(readLocal(), data, record.dirty)
      await begin(cloud, user, plan.upload, plan.download, data)
    } finally {
      starting = false
    }
  }

  async function signOut() {
    const cloud = cloudPromise ? await cloudPromise.catch(() => null) : null
    stopWatch?.()
    stopWatch = null
    timers.forEach((t) => clearTimeout(t))
    timers.clear()
    record = null
    saveRecord(null)
    pending = null
    failed = false
    set({ status: 'off', user: null, conflict: null, message: '' })
    await cloud?.signOut().catch(() => {})
  }

  const stopStored = onStored((key, from) => {
    if (from !== 'page' || !isListKey(key) || !record) return
    markDirty(key)
    if (active()) schedule(key)
  })
  const onOnline = () => void (active() ? flush() : start())
  const onOffline = () => settle()
  /** Leaving the page: send what's waiting now. If it doesn't arrive, it's still marked to send next time. */
  const onHide = () => {
    for (const [key, t] of timers) {
      clearTimeout(t)
      timers.delete(key)
      void upload(key)
    }
  }
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  window.addEventListener('pagehide', onHide)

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
    choose,
    stop() {
      stopStored()
      stopWatch?.()
      timers.forEach((t) => clearTimeout(t))
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('pagehide', onHide)
    },
  }
}
