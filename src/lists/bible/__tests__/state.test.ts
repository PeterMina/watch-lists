import { describe, expect, it } from 'vitest'
import { ticksFileOf as elnahardaFile } from '../../elnaharda/state'
import { BOOKS, bookOf, TOTAL } from '../model'
import {
  bibleSummary,
  emptyState,
  parseState,
  readBibleState,
  readFile,
  serializeState,
  STORAGE_KEY,
  tick,
  ticksFileOf,
  type BibleState,
} from '../state'

const of = (last: string, ...ids: string[]): BibleState => ({ watched: new Set(ids), last })

describe('the stored ticks', () => {
  it('come back as they were', () => {
    expect(parseState(serializeState(of('50', '50-3', '37-1')))).toEqual(of('50', '50-3', '37-1'))
  })

  it.each([null, undefined, 'x', 7, [], {}, { watched: 'all' }, { watched: null, last: 3 }])(
    '%j is no ticks',
    (stored) => expect(parseState(stored)).toEqual(emptyState),
  )

  it('drop what is not an episode or a book', () => {
    expect(parseState({ watched: ['50-3', '50-22', '74-1', 'easter', 50, null], last: '74' })).toEqual(of('', '50-3'))
  })

  it('are read from this browser', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ watched: ['37-1'], last: '37' }))
    expect(readBibleState()).toEqual(of('37', '37-1'))
  })
})

describe('a tick', () => {
  it('goes on and off, and the last book ticked is the one I am in', () => {
    const on = tick(of('37', '37-1'), bookOf(50), '50-1')
    expect(on).toEqual(of('50', '37-1', '50-1'))
    expect(tick(on, bookOf(37), '37-1')).toEqual(of('50', '50-1'))
  })

  it('taken back, the only one, leaves nothing behind: I start at the first book again', () => {
    expect(tick(of('50', '50-1'), bookOf(50), '50-1')).toEqual(emptyState)
  })
})

describe('a ticks file', () => {
  it('goes out and comes back, with the book I am in', () => {
    const file = ticksFileOf(of('50', '50-3', '37-1'), '2026-12-26')
    expect(file.name).toBe('holy-bible-ticks-2026-12-26.json')
    expect(readFile(file.name, file.text)).toMatchObject({ ok: true, count: 2, state: of('50', '50-3', '37-1') })
  })

  it('of another list is refused', () => {
    expect(readFile('one-pace.json', JSON.stringify({ watched: ['romance-dawn'] })).ok).toBe(false)
  })

  it('of النهاردة is refused, though its days look like chapters', () => {
    const { name, text } = elnahardaFile({ watched: new Set(['4-15', '1-1']) })
    expect(readFile(name, text)).toEqual({
      ok: false,
      message: `"${name}" isn't a ticks file from this page. Nothing changed.`,
    })
  })
})

describe('for the home page', () => {
  it('says the next chapter, how far I am, and every book', () => {
    const s = bibleSummary(of('50', '50-1', '50-2', '50-3', ...bookOf(37).episodes.map((e) => e.id)))
    expect(s).toMatchObject({ next: 'إنجيل يوحنا، الأصحاح ٤', done: 7, total: TOTAL })
    expect(s.books).toHaveLength(73)
    expect(s.books[49]).toEqual({ n: 50, part: 3 / 21 })
    expect(s.books[36]).toEqual({ n: 37, part: 1 })
  })

  it('has nothing next when everything is ticked', () => {
    const all = BOOKS.flatMap((b) => b.episodes.map((e) => e.id))
    expect(bibleSummary(of('73', ...all))).toMatchObject({ next: null, done: TOTAL })
  })
})
