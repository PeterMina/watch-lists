// The English Log's logic: progress, Next up, the Add box, and reading a stored or saved log.

import { describe, expect, it } from 'vitest'
import {
  changeEntry,
  emptyForm,
  entryProgress,
  formOf,
  itemsOf,
  logProgress,
  makeId,
  newEntry,
  readForm,
  setTick,
  type Entry,
  type EntryForm,
  type LogState,
} from '../model'
import { makeLogFile, parseState, readLogFile, serializeState, englishSummary } from '../state'
import { countText, groupsText, metaLine, nextLine, otherSeasonsText, summaryNext, tickLabel } from '../text'

const entry = (over: Partial<Entry>): Entry => ({
  id: 'x',
  kind: 'series',
  name: 'Friends',
  seasons: [3, 2],
  where: '',
  watched: [],
  ticked: 0,
  color: 0,
  ...over,
})
const form = (over: Partial<EntryForm>): EntryForm => ({ ...emptyForm, ...over })
const ok = (f: EntryForm) => {
  const r = readForm(f)
  if (!r.ok) throw new Error(r.message)
  return r
}

describe('one entry', () => {
  it('lists every episode, season by season', () => {
    expect(itemsOf({ seasons: [3, 2] })).toEqual(['1-1', '1-2', '1-3', '2-1', '2-2'])
  })

  it('puts Next up after the last tick, so a skipped episode never blocks it', () => {
    expect(entryProgress(entry({})).next).toBe('1-1')
    expect(entryProgress(entry({ watched: ['1-1', '1-3'] }))).toEqual({
      total: 5,
      done: 2,
      next: '2-1',
      finished: false,
      season: 2,
    })
    const end = entryProgress(entry({ watched: ['2-2'] }))
    expect([end.next, end.finished, end.season]).toEqual([null, false, 2])
    expect(entryProgress(entry({ watched: itemsOf({ seasons: [3, 2] }) })).finished).toBe(true)
  })
})

describe('the whole log', () => {
  const friends = entry({ id: 'f', watched: ['1-1'], ticked: 100 })
  const office = entry({ id: 'o', name: 'The Office', seasons: [6], watched: ['1-1', '1-2'], ticked: 200 })
  const movie = entry({ id: 'm', kind: 'movie', name: 'Up', seasons: [1], watched: ['1-1'], ticked: 300 })

  it('follows what you ticked last, skipping anything finished', () => {
    const p = logProgress({ entries: [friends, office, movie] })
    expect([p.next?.entry.id, p.next?.key, p.done, p.total, p.watching, p.finished]).toEqual(['o', '1-3', 4, 12, 2, 1])
    expect(summaryNext(p)).toBe('The Office, episode 3')
  })

  it('starts with the first thing when nothing is ticked', () => {
    const p = logProgress({ entries: [entry({ id: 'a', name: 'A' }), entry({ id: 'b', name: 'B' })] })
    expect(p.next?.entry.id).toBe('a')
    expect(logProgress({ entries: [] }).next).toBeNull()
  })

  it('ticking an episode makes that entry the one you watched last', () => {
    let s: LogState = { entries: [friends, office] }
    s = setTick(s, 'f', '1-2', true, 500)
    expect(logProgress(s).next?.key).toBe('1-3')
    expect(logProgress(s).next?.entry.id).toBe('f')
    s = setTick(s, 'f', '1-2', false, 600)
    expect(s.entries[0].watched).toEqual(['1-1'])
    expect(s.entries[0].ticked).toBe(500)
  })

  it('says how many things are watched and finished', () => {
    expect(groupsText(logProgress({ entries: [friends, office, movie] }))).toBe(
      "You're watching 2 things and finished 1.",
    )
    expect(groupsText(logProgress({ entries: [movie] }))).toBe('You finished it.')
    expect(groupsText(logProgress({ entries: [movie, { ...movie, id: 'm2' }] }))).toBe('You finished both.')
    expect(groupsText(logProgress({ entries: [movie, { ...movie, id: 'm2' }, { ...movie, id: 'm3' }] }))).toBe(
      'You finished all 3.',
    )
    expect(groupsText(logProgress({ entries: [friends] }))).toBe("You're watching 1 thing.")
  })
})

describe('the Add box', () => {
  it('reads a series with episode counts and where you watch it', () => {
    expect(ok(form({ name: '  Friends ', counts: '24, 24 25,', where: 'Netflix' }))).toEqual({
      ok: true,
      name: 'Friends',
      seasons: [24, 24, 25],
      where: 'Netflix',
      upTo: null,
    })
  })

  it('ticks everything up to where you are', () => {
    const r = ok(form({ counts: '3, 2', name: 'F', upToSeason: '2', upToEpisode: '1' }))
    expect(newEntry('series', r, { entries: [] }, 'id1', 900)).toMatchObject({
      watched: ['1-1', '1-2', '1-3', '2-1'],
      ticked: 900,
      color: 0,
    })
    const lessons = ok(form({ kind: 'lessons', name: 'L', counts: '12', upToEpisode: '6', where: 'ignored' }))
    expect([lessons.seasons, lessons.upTo, lessons.where]).toEqual([[12], '1-6', ''])
    expect(ok(form({ kind: 'movie', name: 'Up', watchedMovie: true })).upTo).toBe('1-1')
  })

  it('says what to fix', () => {
    expect(readForm(form({ counts: '24' }))).toMatchObject({ ok: false, field: 'name', message: 'Type a name.' })
    expect(readForm(form({ name: 'x'.repeat(81), counts: '24' }))).toMatchObject({
      field: 'name',
      message: 'Make the name 80 letters or fewer.',
    })
    expect(readForm(form({ name: 'F', counts: Array(61).fill('1').join(',') }))).toMatchObject({
      field: 'counts',
      message: "That's more than 60 seasons. Check the numbers.",
    })
    expect(readForm(form({ kind: 'lessons', name: 'L', counts: '2001' }))).toMatchObject({
      field: 'counts',
      message: 'Type how many lessons there are, from 1 to 2000.',
    })
    expect(readForm(form({ kind: 'lessons', name: 'L', counts: '12', upToEpisode: '13' }))).toMatchObject({
      field: 'upTo',
      message: 'There are 12 lessons. Type a lesson from 1 to 12.',
    })
    expect(readForm(form({ name: 'F', counts: '24, x' }))).toMatchObject({
      ok: false,
      field: 'counts',
      message: 'Type how many episodes each season has, with commas between them, like 24, 24, 25.',
    })
    expect(readForm(form({ name: 'F', counts: '0' }))).toMatchObject({ ok: false, field: 'counts' })
    expect(readForm(form({ kind: 'lessons', name: 'L', counts: '' }))).toMatchObject({ ok: false, field: 'counts' })
    expect(readForm(form({ name: 'F', counts: '24, 24', upToSeason: '3', upToEpisode: '1' }))).toEqual({
      ok: false,
      field: 'upTo',
      message: 'It has 2 seasons. Type a season from 1 to 2.',
    })
    expect(readForm(form({ name: 'F', counts: '24, 10', upToSeason: '2', upToEpisode: '11' }))).toEqual({
      ok: false,
      field: 'upTo',
      message: 'Season 2 has 10 episodes. Type an episode from 1 to 10.',
    })
  })

  it('gives each new entry the next colored page', () => {
    const r = ok(form({ name: 'A', counts: '1' }))
    expect(newEntry('series', r, { entries: [entry({ color: 7 })] }, 'b', 1).color).toBe(0)
    expect(newEntry('series', r, { entries: [entry({ color: 2 })] }, 'b', 1).color).toBe(3)
  })

  it('keeps the ticks that still fit when you change the episodes', () => {
    const e = entry({ watched: ['1-1', '1-3', '2-2'] })
    const changed = changeEntry(e, ok(form({ name: 'Friends!', counts: '2, 2' })))
    expect([changed.name, changed.seasons, changed.watched]).toEqual(['Friends!', [2, 2], ['1-1', '2-2']])
    expect(formOf(e)).toMatchObject({ kind: 'series', name: 'Friends', counts: '3, 2' })
  })

  it('makes short ids', () => {
    expect(makeId(1766448000000, 0.5)).toMatch(/^e[0-9a-z]+$/)
    expect(makeId(1, 0)).not.toBe(makeId(1, 0.9))
  })
})

describe('words on the page', () => {
  it('describes each kind of entry', () => {
    const f = entry({ seasons: [24, 24, 25], where: 'Netflix' })
    expect(metaLine(f)).toBe('Series, 3 seasons, 73 episodes. On Netflix.')
    expect(metaLine(entry({ seasons: [6] }))).toBe('Series, 6 episodes.')
    expect(metaLine(entry({ kind: 'lessons', seasons: [12] }))).toBe(
      'RealLife lessons, 12 lessons. In the RealLife app.',
    )
    expect(metaLine(entry({ kind: 'movie', seasons: [1], where: 'Netflix' }))).toBe('Movie. On Netflix.')
    expect(nextLine(f, '1-4')).toBe('Season 1, episode 4. On Netflix.')
    expect(nextLine(entry({ kind: 'movie', seasons: [1] }), '1-1')).toBe('')
    expect(tickLabel(f, '2-3')).toBe('Friends, season 2, episode 3, watched')
    expect(tickLabel(entry({ kind: 'movie', name: 'Up', seasons: [1] }), '1-1')).toBe('Up, watched')
    expect(countText(entry({ watched: ['1-1'] }))).toBe('1 of 5 watched')
  })

  it('names the other seasons', () => {
    expect(otherSeasonsText(10, 1)).toBe('Show seasons 2 to 10')
    expect(otherSeasonsText(10, 10)).toBe('Show seasons 1 to 9')
    expect(otherSeasonsText(10, 4)).toBe('Show the other 9 seasons')
    expect(otherSeasonsText(2, 2)).toBe('Show season 1')
  })
})

describe('reading a stored or saved log', () => {
  it('keeps good entries and drops broken ones', () => {
    const s = parseState({
      entries: [
        { id: 'a', kind: 'series', name: 'Friends', seasons: [3, 'x', 2], watched: ['1-1', '9-9', '1-1'], color: 9 },
        { id: 'a', kind: 'movie', name: 'Same id', seasons: [1] },
        { id: 'b', kind: 'podcast', name: 'Bad kind', seasons: [1] },
        { id: 'c', kind: 'movie', name: 'Up', seasons: [5], watched: ['1-1'], where: ' Netflix ' },
        { id: 'd', kind: 'lessons', name: 'L', seasons: [12, 4], where: 'here' },
        'junk',
      ],
    })
    expect(s.entries.map((e) => [e.id, e.seasons, e.watched, e.where, e.color])).toEqual([
      ['a', [3, 2], ['1-1'], '', 1],
      ['c', [1], ['1-1'], 'Netflix', 0],
      ['d', [12], [], '', 0],
    ])
    expect(parseState(null)).toEqual({ entries: [] })
    expect(parseState({ entries: 'no' })).toEqual({ entries: [] })
  })

  it('saves to a file and loads it back the same', () => {
    const state: LogState = { entries: [entry({ id: 'a', watched: ['1-2'], ticked: 5 })] }
    const f = makeLogFile(state, '2026-12-23')
    expect(f.name).toBe('english-log-2026-12-23.json')
    expect(f.message).toBe('Saved 1 thing to "english-log-2026-12-23.json". Look in your Downloads folder.')
    const back = readLogFile(f.name, f.text)
    expect(back).toEqual({
      ok: true,
      state,
      message: 'Loaded 1 thing from "english-log-2026-12-23.json", saved on 23 December 2026.',
    })
    expect(serializeState(state)).toEqual({ entries: state.entries })
    expect(readLogFile('x.json', '{"watched":[]}')).toEqual({
      ok: false,
      message: '"x.json" isn\'t a file from English Log. Nothing changed.',
    })
    expect(readLogFile('y.json', '{"entries":[{"id":"b"}]}').ok).toBe(false)
  })

  it('gives the home page what is next', () => {
    const s: LogState = { entries: [entry({ id: 'a', watched: ['1-1'], ticked: 1 })] }
    expect(englishSummary(s)).toEqual({ next: 'Friends, season 1, episode 2', done: 1, total: 5 })
    expect(englishSummary({ entries: [] })).toEqual({ next: null, done: 0, total: 0 })
  })
})
