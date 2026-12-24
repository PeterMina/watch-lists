// Your ticks in the Boot.dev Log, as kept in this browser and as saved to a file.

import { readStored } from '../../shared/storage'
import { makeTicksFile, readTicksFile } from '../../shared/ticksFile'
import raw from './data/bootdev-backend-2026-12-23.json'
import more from './data/bootdev-more-2026-12-24.json'
import { buildPath, nextItem, pathDone, summaryLine, type BootdevPath } from './model'

export const bootdevPath: BootdevPath = buildPath(raw, more)
/** The day the other courses were read from Boot.dev */
export const moreChecked = more.checked

export const STORAGE_KEY = 'bootdev-log-v1'

export interface BootdevState {
  watched: ReadonlySet<string>
}

export const emptyState: BootdevState = { watched: new Set() }

const known = (id: unknown): id is string => typeof id === 'string' && Object.hasOwn(bootdevPath.byId, id)

/** Turns whatever is stored into a good state: unknown ids are dropped. */
export function parseState(stored: unknown): BootdevState {
  const watched = (stored as { watched?: unknown } | null)?.watched
  return Array.isArray(watched) ? { watched: new Set(watched.filter(known)) } : emptyState
}

export const serializeState = (s: BootdevState) => ({ watched: [...s.watched] })

export const ticksFileOf = (s: BootdevState, today?: string) =>
  makeTicksFile('Boot.dev Log', 'bootdev-log-ticks', s.watched, {}, today)

/** Reads a ticks file into a new state. It changes nothing itself. */
export function readFile(fileName: string, text: string) {
  const r = readTicksFile(fileName, text, known, [])
  return r.ok ? { ...r, count: r.ids.length, state: parseState({ watched: r.ids }) } : r
}

/** For the home page card: what's next on the path, and how far you are on it. */
export function bootdevSummary({ watched }: BootdevState) {
  const next = nextItem(bootdevPath, watched)
  return {
    next: next && summaryLine(next),
    done: pathDone(bootdevPath, watched),
    total: bootdevPath.total,
  }
}

export const readBootdevState = () => parseState(readStored(STORAGE_KEY))
