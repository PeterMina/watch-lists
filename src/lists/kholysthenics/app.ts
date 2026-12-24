// The Kholysthenics app is a site of mine at the same address, so what it keeps in this browser can be read
// here. This page only reads it. It never writes there, and never looks at the app's key to GitHub.

import { readStored, writeStored } from '../../shared/storage'
import { fromApp } from './model'
import { readLog, STORAGE_KEY } from './state'

const SESSIONS = 'kh.sessions'
/** Changes it could not send yet: [{ upserts: sessions }] */
const PENDING = 'kh.pending'
const LAST_SYNC = 'kh.lastSync'

type Loose = { _id?: unknown; upserts?: unknown } | null
const list = (v: unknown) => (Array.isArray(v) ? (v as Loose[]) : [])

function readApp(): unknown[] {
  const sessions = new Map(list(readStored(SESSIONS)).map((s) => [s?._id, s]))
  for (const change of list(readStored(PENDING))) for (const s of list(change?.upserts)) sessions.set(s?._id, s)
  return [...sessions.values()]
}

/** Copies my workouts from the app, unless this browser already has them or something newer. */
export function takeFromApp(): void {
  const sessions = fromApp(readApp())
  if (!sessions.length) return
  const last = readStored(LAST_SYNC)
  const at = typeof last === 'string' && !Number.isNaN(Date.parse(last)) ? last : ''
  const mine = readLog()
  if (mine.at && !(Date.parse(at) >= Date.parse(mine.at))) return
  if (JSON.stringify(sessions) === JSON.stringify(mine.sessions)) return
  writeStored(STORAGE_KEY, { at, sessions })
}

/** Takes them now, and again when the app changes them. Returns a function that stops it. */
export function followApp(): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || [SESSIONS, PENDING, LAST_SYNC].includes(e.key)) takeFromApp()
  }
  takeFromApp()
  window.addEventListener('storage', onStorage)
  // back from the app, in this tab or another
  window.addEventListener('pageshow', takeFromApp)
  document.addEventListener('visibilitychange', takeFromApp)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('pageshow', takeFromApp)
    document.removeEventListener('visibilitychange', takeFromApp)
  }
}
