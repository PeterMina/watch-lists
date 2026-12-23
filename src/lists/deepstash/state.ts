// Your books in the Deepstash Log, as kept in this browser and as saved to a file.

import { readStored } from '../../shared/storage'
import { makeTicksFile, readTicksFile } from '../../shared/ticksFile'
import raw from './data/deepstash-books-2026-12-23.json'
import { buildList, cleanName, ownId, places, type DeepstashList, type DeepstashState } from './model'

export const deepstashList: DeepstashList = buildList(raw)

export const STORAGE_KEY = 'deepstash-log-v1'

export const emptyState: DeepstashState = { finished: new Set(), reading: new Set(), last: '', added: new Map() }

const texts = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

/** The books you added, by id. Two spellings of one name are one book, and every device picks the same one. */
function readAdded(v: unknown): Map<string, string> {
  const added = new Map<string, string>()
  for (const typed of texts(v)) {
    const name = cleanName(typed)
    const id = ownId(name)
    const have = added.get(id)
    if (name && (have === undefined || name < have)) added.set(id, name)
  }
  return added
}

/**
 * Turns whatever is stored into a good state. It never depends on the order of the ids, because two
 * devices keep them in different orders: finished wins over reading, and a book in front that isn't
 * being read gives its place to the first one by id.
 */
export function parseState(stored: unknown): DeepstashState {
  const s = (stored ?? {}) as Record<string, unknown>
  const added = readAdded(s.added)
  const known = (id: string) => Object.hasOwn(deepstashList.byId, id) || added.has(id)
  const finished = new Set(texts(s.finished).filter(known))
  const reading = new Set(texts(s.reading).filter((id) => known(id) && !finished.has(id)))
  const last = typeof s.last === 'string' && reading.has(s.last) ? s.last : ([...reading].sort()[0] ?? '')
  return { finished, reading, last, added }
}

export const serializeState = (s: DeepstashState) => ({
  finished: [...s.finished],
  reading: [...s.reading],
  last: s.last,
  added: [...s.added.values()],
})

/** Every book that isn't just standing where it started. */
const touched = (s: DeepstashState) => new Set([...s.finished, ...s.reading, ...s.added.keys()])
export const bookCount = (s: DeepstashState) => touched(s).size

/** The file "Save my books to a file" makes. "watched" counts them all; the other fields say where each one is. */
export const booksFileOf = (s: DeepstashState, today?: string) =>
  makeTicksFile('Deepstash Log', 'deepstash-log-books', touched(s), serializeState(s), today)

/** Reads a books file into a new state. It changes nothing itself. */
export function readFile(fileName: string, text: string) {
  let added = new Map<string, string>()
  try {
    added = readAdded((JSON.parse(text) as { added?: unknown } | null)?.added)
  } catch {
    // not JSON: readTicksFile says so
  }
  const known = (id: string) => Object.hasOwn(deepstashList.byId, id) || added.has(id)
  const r = readTicksFile(fileName, text, known, (data) => parseState(data), 'book')
  return r.ok ? { ...r, count: r.ids.length, state: r.switches } : r
}

/** For the home page card: the book in front (or what to do), and how many are finished. */
export function deepstashSummary(state: DeepstashState) {
  const { reading, shelf, finished } = places(deepstashList, state)
  return {
    reading: reading.length > 0,
    next: reading[0]?.name ?? (shelf.length ? 'Take a book from the shelf' : null),
    done: finished.length,
    total: reading.length + shelf.length + finished.length,
  }
}

export const readDeepstashState = () => parseState(readStored(STORAGE_KEY))
