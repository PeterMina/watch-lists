// Your ticks on النهاردة, as kept in this browser and as saved to a file.
// A tick belongs to a day, not to a video or a year: it stays when the next Coptic year starts.

import { readStored } from '../../shared/storage'
import { makeTicksFile, readTicksFile } from '../../shared/ticksFile'
import { isKnown } from './model'

export const STORAGE_KEY = 'elnaharda-v1'
const PAGE = 'النهاردة'

export interface ElnahardaState {
  watched: ReadonlySet<string>
}

export const emptyState: ElnahardaState = { watched: new Set() }

/** Turns whatever is stored into a good state: unknown ids are dropped. */
export function parseState(stored: unknown): ElnahardaState {
  const watched = (stored as { watched?: unknown } | null)?.watched
  return Array.isArray(watched) ? { watched: new Set(watched.filter(isKnown)) } : emptyState
}

export const serializeState = (s: ElnahardaState) => ({ watched: [...s.watched] })

export const ticksFileOf = (s: ElnahardaState, today?: string) =>
  makeTicksFile(PAGE, 'elnaharda-ticks', s.watched, {}, today)

/** Reads a ticks file into a new state. It changes nothing itself. The Bible's chapters ("4-15") look like days. */
export function readFile(fileName: string, text: string) {
  const r = readTicksFile(fileName, text, isKnown, [], 'tick', PAGE)
  return r.ok ? { ...r, count: r.ids.length, state: parseState({ watched: r.ids }) } : r
}

export const readElnahardaState = () => parseState(readStored(STORAGE_KEY))
