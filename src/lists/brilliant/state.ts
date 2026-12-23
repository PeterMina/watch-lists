// Your ticks in the Brilliant Log, as kept in this browser and as saved to a file.

import { readStored } from '../../shared/storage'
import { makeTicksFile, readTicksFile } from '../../shared/ticksFile'
import raw from './data/brilliant-paths-2026-12-23.json'
import { buildList, nextCourse, summaryLine, type BrilliantList, type BrilliantState } from './model'

export const brilliantList: BrilliantList = buildList(raw)

export const STORAGE_KEY = 'brilliant-log-v1'

export const emptyState: BrilliantState = { watched: new Set(), last: '' }

const known = (id: unknown): id is string => typeof id === 'string' && brilliantList.courses.has(id)
const pathId = (id: unknown) => (brilliantList.paths.some((p) => p.id === id) ? (id as string) : '')

/** Turns whatever is stored into a good state: unknown courses and paths are dropped. */
export function parseState(stored: unknown): BrilliantState {
  const { watched, last } = (stored ?? {}) as Record<string, unknown>
  return { watched: new Set(Array.isArray(watched) ? watched.filter(known) : []), last: pathId(last) }
}

export const serializeState = (s: BrilliantState) => ({ watched: [...s.watched], last: s.last })

export const ticksFileOf = (s: BrilliantState, today?: string) =>
  makeTicksFile('Brilliant Log', 'brilliant-log-ticks', s.watched, { last: s.last }, today)

/** Reads a ticks file into a new state. It changes nothing itself. */
export function readFile(fileName: string, text: string) {
  const r = readTicksFile(fileName, text, known, (data) => ({ last: data.last }))
  return r.ok ? { ...r, count: r.ids.length, state: parseState({ watched: r.ids, last: r.switches.last }) } : r
}

/** For the home page card: what's next, how far you are, and the pads of the path you're on. */
export function brilliantSummary(state: BrilliantState) {
  const next = nextCourse(brilliantList, state)
  const path = next?.path ?? brilliantList.paths[0]
  return {
    next: next && summaryLine(next),
    done: state.watched.size,
    total: brilliantList.courses.size,
    subject: path.subject,
    pads: path.courses.map((c) => state.watched.has(c.slug)),
    /** The pad you're at, or -1 when every course is done */
    at: next ? next.number - 1 : -1,
  }
}

export const readBrilliantState = () => parseState(readStored(STORAGE_KEY))
