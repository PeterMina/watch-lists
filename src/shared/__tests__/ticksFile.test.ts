import { describe, expect, it } from 'vitest'
import { formatMinutes, joinAnd, numberRange } from '../format'
import { makeTicksFile, readTicksFile, replaceQuestion, savedMessage } from '../ticksFile'

const known = new Set(['romance-dawn-01', 'romance-dawn-02', 'orange-town-01'])
const isKnown = (id: string) => known.has(id)
const SWITCHES = ['showTitles', 'showFiller', 'showFilms'] as const

describe('format', () => {
  it('writes minutes the way the page does', () => {
    expect(formatMinutes(17)).toBe('17 min')
    expect(formatMinutes(120)).toBe('2 h')
    expect(formatMinutes(149, true)).toBe('about 2 h 29 min')
  })
  it('joins words and number ranges', () => {
    expect(joinAnd(['1 movie'])).toBe('1 movie')
    expect(joinAnd(['a', 'b', 'c'])).toBe('a, b and c')
    expect(numberRange('19-21')).toBe('19–21')
  })
})

describe('ticks file', () => {
  it("saves the ticks and switches in the old page's shape", () => {
    const f = makeTicksFile(
      'One Pace Log',
      'one-pace-log-ticks',
      ['romance-dawn-01'],
      { showTitles: true },
      '2026-12-21',
    )
    expect(f.name).toBe('one-pace-log-ticks-2026-12-21.json')
    expect(JSON.parse(f.text)).toEqual({
      page: 'One Pace Log',
      saved: '2026-12-21',
      watched: ['romance-dawn-01'],
      showTitles: true,
    })
    expect(savedMessage(f.count, f.name)).toBe(
      'Saved 1 tick to "one-pace-log-ticks-2026-12-21.json". Look in your Downloads folder.',
    )
  })

  it('loads a file the old page saved', () => {
    const text = JSON.stringify({
      page: 'One Pace Log',
      saved: '2026-12-21',
      watched: ['romance-dawn-01', 'romance-dawn-02', 'romance-dawn-02', 'not-a-part'],
      showTitles: false,
      showFiller: 'yes',
      showFilms: true,
    })
    const r = readTicksFile('ticks.json', text, isKnown, SWITCHES)
    expect(r).toEqual({
      ok: true,
      ids: ['romance-dawn-01', 'romance-dawn-02'],
      switches: { showTitles: false, showFilms: true },
      message:
        'Loaded 2 ticks from "ticks.json", saved on 21 December 2026. 2 of them didn\'t match this list and were left out.',
    })
  })

  it('says "was" for one left out, and nothing about the date when there is none', () => {
    const r = readTicksFile('t.json', JSON.stringify({ watched: ['orange-town-01', 'nope'] }), isKnown, SWITCHES)
    expect(r.message).toBe('Loaded 1 tick from "t.json". 1 of them didn\'t match this list and was left out.')
  })

  it("changes nothing for a file that isn't a ticks file", () => {
    expect(readTicksFile('photo.json', 'not json', isKnown, SWITCHES)).toEqual({
      ok: false,
      message: '"photo.json" isn\'t a ticks file from this page. Nothing changed.',
    })
    expect(readTicksFile('list.json', JSON.stringify({ watched: 'romance-dawn-01' }), isKnown, SWITCHES).ok).toBe(false)
    expect(readTicksFile('null.json', 'null', isKnown, SWITCHES).ok).toBe(false)
  })

  it('changes nothing when no tick matches this list', () => {
    expect(readTicksFile('conan.json', JSON.stringify({ watched: ['1', '2'] }), isKnown, SWITCHES)).toEqual({
      ok: false,
      message: 'None of the ticks in "conan.json" match this list. Nothing changed.',
    })
  })

  it('accepts an empty file of ticks', () => {
    const r = readTicksFile('empty.json', JSON.stringify({ watched: [] }), isKnown, SWITCHES)
    expect(r).toMatchObject({ ok: true, ids: [], message: 'Loaded 0 ticks from "empty.json".' })
  })

  it('asks before it replaces ticks', () => {
    expect(replaceQuestion(1, 6)).toBe('Replace your 1 tick with the 6 in this file?')
  })
})
