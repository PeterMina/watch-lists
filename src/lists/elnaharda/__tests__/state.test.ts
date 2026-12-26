import { describe, expect, it } from 'vitest'
import { ticksFileOf as bibleFile } from '../../bible/state'
import {
  emptyState,
  parseState,
  readElnahardaState,
  readFile,
  serializeState,
  STORAGE_KEY,
  ticksFileOf,
} from '../state'

const of = (...ids: string[]) => ({ watched: new Set(ids) })

describe('the stored ticks', () => {
  it('come back as they were', () => {
    expect(parseState(serializeState(of('4-15', 'easter')))).toEqual(of('4-15', 'easter'))
  })

  it.each([null, undefined, 'x', 7, [], {}, { watched: 'all' }])('%j is no ticks', (stored) => {
    expect(parseState(stored)).toEqual(emptyState)
  })

  it('drop what is not a day', () => {
    expect(parseState({ watched: ['4-15', '4-31', 'christmas', 4, null] })).toEqual(of('4-15'))
  })

  it('are read from this browser', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ watched: ['1-1'] }))
    expect(readElnahardaState()).toEqual(of('1-1'))
  })
})

describe('a ticks file', () => {
  it('goes out and comes back', () => {
    const file = ticksFileOf(of('4-15', 'easter'), '2026-12-24')
    expect(file.name).toBe('elnaharda-ticks-2026-12-24.json')
    const back = readFile(file.name, file.text)
    expect(back).toMatchObject({ ok: true, count: 2, state: of('4-15', 'easter') })
  })

  it('of another list is refused', () => {
    expect(readFile('one-pace.json', JSON.stringify({ watched: ['romance-dawn'] })).ok).toBe(false)
  })

  it('of الكتاب المقدس is refused, though its chapters look like days', () => {
    const { name, text } = bibleFile({ watched: new Set(['4-15', '1-1']), last: '4' })
    expect(readFile(name, text)).toMatchObject({ ok: false, message: expect.stringContaining('Nothing changed.') })
  })
})
