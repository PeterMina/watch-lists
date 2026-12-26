// Your ticks on the Bible, as kept in this browser and as saved to a file.

import { readStored } from '../../shared/storage'
import { makeTicksFile, readTicksFile } from '../../shared/ticksFile'
import { BOOKS, isKnown, nextUp, seenIn, TOTAL, type Book } from './model'
import { placeText } from './text'

export const STORAGE_KEY = 'holy-bible-v1'
const PAGE = 'الكتاب المقدس'

export interface BibleState {
  watched: ReadonlySet<string>
  /** The number of the book I ticked last ("50"), where Next up goes on. "" before the first tick. */
  last: string
}

export const emptyState: BibleState = { watched: new Set(), last: '' }

const bookNumber = (n: unknown) => (BOOKS.some((b) => String(b.n) === n) ? (n as string) : '')

/** Turns whatever is stored into a good state: unknown episodes and books are dropped. */
export function parseState(stored: unknown): BibleState {
  const { watched, last } = (stored ?? {}) as Record<string, unknown>
  return { watched: new Set(Array.isArray(watched) ? watched.filter(isKnown) : []), last: bookNumber(last) }
}

export const serializeState = (s: BibleState) => ({ watched: [...s.watched], last: s.last })

/** On, and that's the book I'm in now. Or off again, and without any tick I'm in no book. */
export function tick(s: BibleState, book: Book, id: string): BibleState {
  const watched = new Set(s.watched)
  if (!watched.delete(id)) return { watched: watched.add(id), last: String(book.n) }
  return watched.size ? { ...s, watched } : emptyState
}

export const ticksFileOf = (s: BibleState, today?: string) =>
  makeTicksFile(PAGE, 'holy-bible-ticks', s.watched, { last: s.last }, today)

/** Reads a ticks file into a new state. It changes nothing itself. The days of النهاردة ("4-15") look like chapters. */
export function readFile(fileName: string, text: string) {
  const r = readTicksFile(fileName, text, isKnown, (data) => ({ last: data.last }), 'tick', PAGE)
  return r.ok ? { ...r, count: r.ids.length, state: parseState({ watched: r.ids, last: r.switches.last }) } : r
}

/** For the home page: the next chapter, how far I am, and how much of each book I've seen (0 to 1). */
export function bibleSummary(state: BibleState) {
  const next = nextUp(state)
  return {
    next: next && placeText(next.book, next.episode),
    done: state.watched.size,
    total: TOTAL,
    books: BOOKS.map((b) => ({
      n: b.n,
      part: seenIn(b, state.watched) / b.episodes.length,
    })),
  }
}

export const readBibleState = () => parseState(readStored(STORAGE_KEY))
