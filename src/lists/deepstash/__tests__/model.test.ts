import { describe, expect, it } from 'vitest'
import {
  addBook,
  findBook,
  lookOf,
  moveBook,
  MOST_ADDED,
  ownId,
  places,
  removeBook,
  type DeepstashState,
} from '../model'
import {
  bookCount,
  booksFileOf,
  deepstashList as list,
  deepstashSummary,
  emptyState,
  parseState,
  readFile,
  serializeState,
} from '../state'

const id = (name: string) => list.books.find((b) => b.name === name)!.id
const [HABITS, DEEP, RANGE] = [id('Atomic Habits'), id('Deep Work'), id('Range')]
const names = (books: { name: string }[]) => books.map((b) => b.name)
function added(state: DeepstashState, name: string): DeepstashState {
  const r = addBook(list, state, name)
  if (!r.ok) throw new Error(r.reason)
  return r.state
}

describe('the real shelf', () => {
  it('has 31 books, each once, with a link to its page', () => {
    expect(list.books).toHaveLength(31)
    expect(new Set(list.books.map((b) => b.id)).size).toBe(31)
    for (const b of list.books) expect(b.url).toMatch(/^https:\/\/deepstash\.com\/book\/\d+\/[a-z0-9-]+$/)
  })

  it('starts with every book to read', () => {
    const p = places(list, emptyState)
    expect(p.shelf).toHaveLength(31)
    expect(p.reading).toEqual([])
    expect(p.finished).toEqual([])
  })
})

describe('moving a book', () => {
  it('the one you start comes in front, and leaves the shelf', () => {
    const s = moveBook(moveBook(emptyState, DEEP, 'reading'), HABITS, 'reading')
    const p = places(list, s)
    expect(names(p.reading)).toEqual(['Atomic Habits', 'Deep Work'])
    expect(p.shelf).toHaveLength(29)
    expect(names(places(list, moveBook(s, DEEP, 'reading')).reading)).toEqual(['Deep Work', 'Atomic Habits'])
  })

  it('finishing the one in front brings the next one forward', () => {
    const s = moveBook(moveBook(moveBook(emptyState, DEEP, 'reading'), HABITS, 'reading'), HABITS, 'finished')
    expect(names(places(list, s).reading)).toEqual(['Deep Work'])
    expect(names(places(list, s).finished)).toEqual(['Atomic Habits'])
    expect(s.last).toBe(DEEP)
  })

  it('puts it back on the shelf', () => {
    const s = moveBook(moveBook(emptyState, HABITS, 'finished'), HABITS, 'shelf')
    expect(places(list, s).shelf).toHaveLength(31)
    expect(s).toEqual(emptyState)
  })
})

describe('your own books', () => {
  it('stand first on the shelf, with a tidy name and no link', () => {
    const s = added(emptyState, '  The   Hobbit ')
    expect(places(list, s).shelf[0]).toEqual({ id: 'my:the hobbit', name: 'The Hobbit', by: '', url: null })
    expect(places(list, s).shelf).toHaveLength(32)
  })

  it("are not added twice, and neither are Deepstash's own", () => {
    const s = added(emptyState, 'The Hobbit')
    expect(addBook(list, s, 'the hobbit')).toEqual({ ok: false, reason: 'have', id: 'my:the hobbit' })
    expect(addBook(list, s, 'atomic habits')).toEqual({ ok: false, reason: 'have', id: HABITS })
    expect(addBook(list, s, '   ')).toEqual({ ok: false, reason: 'empty' })
  })

  it('stop at a number the account can keep', () => {
    const full = parseState({ added: Array.from({ length: MOST_ADDED }, (_, i) => `Book ${i} ${'x'.repeat(200)}`) })
    expect(full.added.size).toBe(MOST_ADDED)
    expect(addBook(list, full, 'One more')).toEqual({ ok: false, reason: 'full' })
    const read = { ...serializeState(full), finished: [...full.added.keys()] }
    expect(JSON.stringify(read).length).toBeLessThan(200_000)
  })

  it('can be taken away again, from any place', () => {
    const s = moveBook(added(emptyState, 'The Hobbit'), ownId('The Hobbit'), 'reading')
    expect(removeBook(s, ownId('The Hobbit'))).toEqual(emptyState)
    expect(removeBook(s, HABITS)).toBe(s)
  })

  it('may have a name every object has', () => {
    const s = added(emptyState, 'constructor')
    expect(findBook(list, s, 'my:constructor')?.name).toBe('constructor')
    expect(findBook(list, s, 'constructor')).toBeUndefined()
  })

  it('always look the same', () => {
    const [b] = places(list, added(emptyState, 'The Hobbit')).shelf
    expect(lookOf(list, b)).toEqual(lookOf(list, b))
    expect(lookOf(list, b).height).toBeGreaterThanOrEqual(176)
    expect(lookOf(list, b).color).toMatch(/^#/)
  })
})

describe('what is stored', () => {
  it('survives anything broken', () => {
    for (const bad of [null, 1, 'x', [], {}, { finished: 'x', reading: [1], added: [null, ' '], last: 3 }])
      expect(parseState(bad)).toEqual(emptyState)
  })

  it('finished wins over reading, and a book it does not know is dropped', () => {
    const s = parseState({ finished: [HABITS, 'my:gone'], reading: [HABITS, DEEP], last: HABITS, added: [] })
    expect(serializeState(s)).toEqual({ finished: [HABITS], reading: [DEEP], last: DEEP, added: [] })
  })

  it('gives one answer whatever the order', () => {
    const one = { finished: [RANGE], reading: [HABITS, DEEP], last: 'gone', added: ['Dune', 'dune', 'DUNE'] }
    const two = { finished: [RANGE], reading: [DEEP, HABITS], last: 'gone', added: ['DUNE', 'dune', 'Dune'] }
    expect(parseState(one).last).toBe(parseState(two).last)
    expect([...parseState(one).added]).toEqual([...parseState(two).added])
    expect(parseState(one).added.size).toBe(1)
  })

  it('comes back the same from a file, with your own books', () => {
    const s = moveBook(moveBook(added(emptyState, 'The Hobbit'), HABITS, 'finished'), ownId('The Hobbit'), 'reading')
    const file = booksFileOf(s, '2026-12-23')
    expect(file).toMatchObject({ name: 'deepstash-log-books-2026-12-23.json', count: 2 })
    expect(readFile(file.name, file.text)).toMatchObject({ ok: true, count: 2, state: s })
  })

  it('says books, not ticks, when a file is wrong', () => {
    expect(readFile('x.json', 'nope')).toEqual({
      ok: false,
      message: '"x.json" isn\'t a books file from this page. Nothing changed.',
    })
    expect(readFile('x.json', '{"watched":["conan"]}')).toMatchObject({ ok: false })
  })

  it('makes the home page card', () => {
    expect(deepstashSummary(emptyState)).toMatchObject({ reading: false, done: 0, total: 31 })
    const s = moveBook(moveBook(added(emptyState, 'The Hobbit'), RANGE, 'finished'), HABITS, 'reading')
    expect(deepstashSummary(s)).toEqual({ reading: true, next: 'Atomic Habits', done: 1, total: 32 })
    expect(deepstashSummary(moveBook(s, HABITS, 'finished')).next).toBe('Take a book from the shelf')
    const all = parseState({ finished: list.books.map((b) => b.id) })
    expect(deepstashSummary(all)).toEqual({ reading: false, next: null, done: 31, total: 31 })
    expect(bookCount(s)).toBe(3)
  })
})
