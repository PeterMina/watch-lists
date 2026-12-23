// The books in the Deepstash Log: 31 from Deepstash, and the ones you add. A book stands on the shelf,
// is being read, or is finished. No React in here.

export interface Book {
  id: string
  name: string
  /** "" when Deepstash's page doesn't say */
  by: string
  /** Its page on Deepstash, or null for a book you added */
  url: string | null
}

export interface RawBooks {
  checked: string
  books: { id: string; slug: string; name: string; by: string }[]
}

export interface DeepstashList {
  checked: string
  books: Book[]
  byId: Record<string, Book>
}

export interface DeepstashState {
  finished: ReadonlySet<string>
  reading: ReadonlySet<string>
  /** The book in front, of the ones you're reading. "" when you read none. */
  last: string
  /** The names of the books you added, by their id */
  added: ReadonlyMap<string, string>
}

export const buildList = (raw: RawBooks): DeepstashList => {
  const books = raw.books.map(({ id, slug, name, by }): Book => ({
    id,
    name,
    by,
    url: `https://deepstash.com/book/${id}/${slug}`,
  }))
  return { checked: raw.checked, books, byId: Object.fromEntries(books.map((b) => [b.id, b])) }
}

const LONGEST_NAME = 120
/** Far more than a shelf needs, and small enough for the account to keep. */
export const MOST_ADDED = 300

export const cleanName = (name: string) =>
  name.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, LONGEST_NAME).trim()

/** The same name in small letters is the same book, on every device. */
export const ownId = (name: string) => `my:${cleanName(name).toLowerCase()}`

export const findBook = (list: DeepstashList, state: DeepstashState, id: string): Book | undefined => {
  if (Object.hasOwn(list.byId, id)) return list.byId[id]
  const name = state.added.get(id)
  return name === undefined ? undefined : { id, name, by: '', url: null }
}

/** The three places, as books. New ones come first. */
export function places(list: DeepstashList, state: DeepstashState) {
  const books = (ids: Iterable<string>) => [...ids].reverse().flatMap((id) => findBook(list, state, id) ?? [])
  const { finished, reading, last } = state
  const free = (b: Book) => !finished.has(b.id) && !reading.has(b.id)
  const open = books(reading)
  return {
    reading: [...open.filter((b) => b.id === last), ...open.filter((b) => b.id !== last)],
    shelf: [...books(state.added.keys()), ...list.books].filter(free),
    finished: books(finished),
  }
}

export type Place = 'shelf' | 'reading' | 'finished'

/** Moves a book. One you start, or go back to, comes in front. */
export function moveBook(state: DeepstashState, id: string, to: Place): DeepstashState {
  const finished = new Set(state.finished)
  const reading = new Set(state.reading)
  finished.delete(id)
  reading.delete(id)
  if (to === 'finished') finished.add(id)
  if (to === 'reading') reading.add(id)
  const last = to === 'reading' ? id : state.last === id ? ([...reading].pop() ?? '') : state.last
  return { ...state, finished, reading, last }
}

export type Added =
  | { ok: true; state: DeepstashState; id: string }
  | { ok: false; reason: 'empty' | 'full' }
  | { ok: false; reason: 'have'; id: string }

/** Puts a book you typed on the shelf, unless it's there already. */
export function addBook(list: DeepstashList, state: DeepstashState, typed: string): Added {
  const name = cleanName(typed)
  if (!name) return { ok: false, reason: 'empty' }
  const same = list.books.find((b) => b.name.toLowerCase() === name.toLowerCase())
  const id = same?.id ?? ownId(name)
  if (same || state.added.has(id)) return { ok: false, reason: 'have', id }
  if (state.added.size >= MOST_ADDED) return { ok: false, reason: 'full' }
  return { ok: true, id, state: { ...state, added: new Map(state.added).set(id, name) } }
}

/** Takes a book you added away for good. Deepstash's own books stay. */
export function removeBook(state: DeepstashState, id: string): DeepstashState {
  if (!state.added.has(id)) return state
  const added = new Map(state.added)
  added.delete(id)
  return { ...moveBook(state, id, 'shelf'), added }
}

export interface Look {
  color: string
  ink: string
  width: number
  height: number
}

const COLORS: [string, string][] = [
  ['#1d2f6f', '#fff'],
  ['#d6402b', '#fff'],
  ['#fff6e4', '#2a1218'],
  ['#0f7a6c', '#fff'],
  ['#ffb52e', '#2a1218'],
  ['#5b2a86', '#fff'],
  ['#2a1218', '#ffd98a'],
  ['#8fd0ee', '#12263f'],
]

/** A book's colour and size. They come from its place in the list, or its name, so it always looks the same. */
export function lookOf(list: DeepstashList, book: Book): Look {
  const at = list.books.indexOf(book)
  const i = at >= 0 ? at : [...book.id].reduce((sum, c) => (sum * 31 + c.codePointAt(0)!) % 9973, 7)
  const [color, ink] = COLORS[(i * 3 + Math.floor(i / 8)) % 8]
  const n = book.name.length
  return { color, ink, width: n > 30 ? 66 : n > 21 ? 56 : n > 13 ? 46 : 40, height: 176 + ((i * 37) % 5) * 13 }
}
