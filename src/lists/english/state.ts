// Your English Log as kept in this browser, and as saved to a file.

import { isoDay, longDay, plural } from '../../shared/format'
import { readStored } from '../../shared/storage'
import type { ListSummary } from '../one-pace/state'
import {
  COLORS,
  itemsOf,
  logProgress,
  MAX_EPISODES,
  MAX_NAME,
  MAX_SEASONS,
  MAX_WHERE,
  type Entry,
  type Kind,
  type LogState,
} from './model'
import { summaryNext } from './text'

export const STORAGE_KEY = 'english-log-v1'
export const emptyState: LogState = { entries: [] }

const isKind = (v: unknown): v is Kind => v === 'movie' || v === 'series' || v === 'lessons'
const isCount = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= MAX_EPISODES
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** One entry, checked. Anything broken is dropped, and ticks on episodes that don't exist go. */
function readEntry(raw: unknown, seen: Set<string>): Entry | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const id = typeof r.id === 'string' && /^[\w-]{1,40}$/.test(r.id) ? r.id : null
  const name = text(r.name, MAX_NAME)
  if (!id || seen.has(id) || !isKind(r.kind) || !name || !Array.isArray(r.seasons)) return null
  let seasons = r.seasons.filter(isCount).slice(0, MAX_SEASONS)
  if (r.kind === 'movie') seasons = [1]
  else if (r.kind === 'lessons') seasons = seasons.slice(0, 1)
  if (!seasons.length) return null
  const items = new Set(itemsOf({ seasons }))
  const watched = Array.isArray(r.watched)
    ? [...new Set(r.watched.filter((k) => typeof k === 'string' && items.has(k)))]
    : []
  seen.add(id)
  return {
    id,
    kind: r.kind,
    name,
    seasons,
    where: r.kind === 'lessons' ? '' : text(r.where, MAX_WHERE),
    watched,
    ticked: typeof r.ticked === 'number' && r.ticked > 0 ? r.ticked : 0,
    color: Number.isInteger(r.color) && (r.color as number) >= 0 ? (r.color as number) % COLORS : 0,
  }
}

/** Turns whatever is stored into a good log. */
export function parseState(raw: unknown): LogState {
  const list = raw && typeof raw === 'object' ? (raw as Record<string, unknown>).entries : null
  if (!Array.isArray(list)) return emptyState
  const seen = new Set<string>()
  return { entries: list.map((e) => readEntry(e, seen)).filter((e): e is Entry => e !== null) }
}

export const serializeState = (s: LogState) => ({ entries: s.entries })

export const readEnglishState = () => parseState(readStored(STORAGE_KEY))

/** For the home page card: what's next and how many episodes are done. */
export function englishSummary(state: LogState): ListSummary {
  const p = logProgress(state)
  return { next: summaryNext(p), done: p.done, total: p.total }
}

/* ---------- save to a file, load from a file ---------- */

const things = (n: number) => plural(n, 'thing')

export function makeLogFile(state: LogState, today = isoDay()): { name: string; text: string; message: string } {
  const name = `english-log-${today}.json`
  const data = { page: 'English Log', saved: today, ...serializeState(state) }
  return {
    name,
    text: JSON.stringify(data, null, 1),
    message: `Saved ${things(state.entries.length)} to "${name}". Look in your Downloads folder.`,
  }
}

export type LoadedLog = { ok: false; message: string } | { ok: true; state: LogState; message: string }

export function readLogFile(fileName: string, fileText: string): LoadedLog {
  let data: unknown = null
  try {
    data = JSON.parse(fileText)
  } catch {
    // not JSON: handled below
  }
  const entries = (data as { entries?: unknown } | null)?.entries
  if (!data || typeof data !== 'object' || !Array.isArray(entries)) {
    return { ok: false, message: `"${fileName}" isn't a file from English Log. Nothing changed.` }
  }
  const state = parseState(data)
  if (entries.length && !state.entries.length) {
    return { ok: false, message: `Nothing in "${fileName}" could be read. Nothing changed.` }
  }
  const when = longDay((data as { saved?: unknown }).saved)
  const left = entries.length - state.entries.length
  const message =
    `Loaded ${things(state.entries.length)} from "${fileName}"${when ? `, saved on ${when}` : ''}.` +
    (left ? ` ${left} of them couldn't be read and ${left === 1 ? 'was' : 'were'} left out.` : '')
  return { ok: true, state, message }
}

export const replaceLogQuestion = (have: number, incoming: number) =>
  `Replace the ${things(have)} in your log with the ${incoming} in this file?`
