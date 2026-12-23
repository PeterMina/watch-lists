// The Marvel list logic on a small made-up list, with every answer worked out by hand.

import { describe, expect, it } from 'vitest'
import { buildList, DEFAULT_SWITCHES, SWITCH_ORDER, switchOf, type SwitchId } from '../model'
import { getProgress, progressSub, progressText, summaryNext, whereText, type MarvelState } from '../progress'
import { infoLine } from '../text'
import { fixture as list, rawFixture } from './fixture'

const ids = (items: { id: string }[]) => items.map((t) => t.id)
const state = (watched: string[], over: Partial<MarvelState> = {}): MarvelState => ({
  watched: new Set(watched),
  order: 'release',
  switches: DEFAULT_SWITCHES,
  ...over,
})

describe('building the list', () => {
  it('names a season only when the show has more than one', () => {
    expect(list.byId['loki-s1'].name).toBe('Loki, season 1')
    expect(list.byId['loki-s2'].name).toBe('Loki, season 2')
    expect(list.byId.wanda.name).toBe('WandaVision')
    expect(list.byId['daredevil-s1'].name).toBe('Daredevil')
  })

  it('puts each group behind its switch', () => {
    expect(switchOf('studios-movie')).toBe('movies')
    expect(switchOf('one-shot')).toBe('shorts')
    expect(switchOf('studios-special')).toBe('shorts')
    expect(switchOf('netflix')).toBe('tv')
    expect(switchOf('sony-ssu')).toBe('spider')
    expect(list.byId['x-men'].switch).toBe('xmen')
  })

  it("marks titles that aren't out yet", () => {
    expect(list.byId['secret-wars'].coming).toBe(true)
    expect(list.byId['iron-man'].coming).toBe(false)
    expect(buildList(rawFixture, '2027-12-17').byId['secret-wars'].coming).toBe(false)
  })

  it('release order: phases by date, other studios by when they came out, their own phase first', () => {
    expect(list.release.map((s) => [s.id, s.stop, s.title, s.sub])).toEqual([
      ['before', 'Before', 'Before the MCU', 'Other studios, 2000 to 2000'],
      ['phase-1', '1', 'Phase One', 'The Infinity Saga, 2008 to 2014'],
      ['phase-2', '2', 'Phase Two', 'The Infinity Saga, 2013 to 2027'],
    ])
    expect(list.release.map((s) => ids(s.items))).toEqual([
      ['x-men'],
      ['iron-man', 'hulk', 'cap', 'consultant', 'late-short'],
      ['iron-man-3', 'loki-s1', 'loki-s2', 'wanda', 'daredevil-s1', 'secret-wars'],
    ])
    expect(list.release[1].blurb).toBe('Phase one blurb.')
  })

  it("story order: Marvel's timeline cut into its sections, then the rest by date", () => {
    expect(list.story.map((s) => [s.stop, s.title])).toEqual([
      ['1', 'The past'],
      ['2', 'Iron Man on'],
      ['3', "Not in Marvel's timeline"],
    ])
    expect(list.story.map((s) => ids(s.items))).toEqual([
      ['cap', 'late-short'],
      ['iron-man', 'hulk', 'consultant', 'iron-man-3', 'loki-s1', 'loki-s2'],
      ['x-men', 'wanda', 'daredevil-s1', 'secret-wars'],
    ])
  })

  it("refuses story sections that don't fit the timeline", () => {
    const bad = { ...rawFixture, storySections: [{ from: 'nope', title: 'x', blurb: '' }] }
    expect(() => buildList(bad, '2026-12-23')).toThrow(/doesn't fit/)
  })
})

describe('progress', () => {
  it('counts the titles that show and are out, with their time', () => {
    const p = getProgress(list, state([]))
    expect([p.total, p.done, p.totalMin, p.noTime]).toEqual([7, 0, 1142, 1])
    expect(p.next?.id).toBe('iron-man')
    expect(p.stats.map((s) => [s.hidden, s.count, s.meta])).toEqual([
      [true, 0, 'Nothing out yet.'],
      [false, 3, '3 movies, about 6 h 2 min. Nothing watched yet.'],
      [false, 4, '1 movie and 3 show seasons, about 13 h. Nothing watched yet.'],
    ])
    expect(progressText(p)).toBe('0 of 7 watched')
    expect(progressSub(p)).toBe(
      "About 19 h to watch. Shows aren't in the hours: the sources give no running time for a whole season.",
    )
    expect(whereText(p)).toEqual({ before: 'Start with ', bold: 'Phase One', after: '.' })
  })

  it('a skipped title never blocks Next up', () => {
    const p = getProgress(list, state(['iron-man', 'cap']))
    expect(p.next?.id).toBe('iron-man-3')
    expect(p.current).toBe(2)
    expect(p.stats.map((s) => [s.current, s.done, s.doneCount])).toEqual([
      [false, false, 0],
      [false, false, 2],
      [true, false, 0],
    ])
    expect(p.stats[1].meta).toBe("3 movies, about 6 h 2 min. You've watched 2.")
    expect(progressText(p)).toBe('2 of 7 watched')
    expect(progressSub(p)).toBe(
      "About 4 h watched and 15 h left. Shows aren't in the hours: the sources give no running time for a whole season.",
    )
    expect(whereText(p)).toEqual({ before: 'You are in ', bold: 'Phase Two', after: '. 0 of 4 watched.' })
    expect(summaryNext(p.next)).toBe('Iron Man 3 (2013)')
  })

  it('story order walks the timeline instead', () => {
    const p = getProgress(list, state(['iron-man', 'cap'], { order: 'story' }))
    expect(p.next?.id).toBe('hulk')
    expect(p.current).toBe(1)
    expect(p.total).toBe(7)
  })

  it('switches add titles, and a title that is not out never counts', () => {
    const all: SwitchId[] = [...SWITCH_ORDER]
    const p = getProgress(list, state([], { switches: all }))
    expect(p.total).toBe(11)
    expect(p.next?.id).toBe('x-men')
    expect(p.stats[0].hidden).toBe(false)
    expect(whereText(p)).toEqual({ before: 'Start with ', bold: 'Before the MCU', after: '.' })
    expect(p.noTime).toBe(2)
  })

  it('names the titles without a time when they are not all shows', () => {
    const noTimeShort = buildList(
      { ...rawFixture, titles: rawFixture.titles.map((t) => (t.id === 'hulk' ? { ...t, minutes: null } : t)) },
      '2026-12-23',
    )
    const p = getProgress(noTimeShort, state([]))
    expect(progressSub(p)).toBe(
      "About 17 h to watch. 2 titles have no running time in the sources, so they aren't counted.",
    )
  })

  it('every switch off shows nothing', () => {
    const p = getProgress(list, state(['iron-man'], { switches: [] }))
    expect([p.total, p.next]).toEqual([0, null])
    expect(p.stats.every((s) => s.hidden)).toBe(true)
    expect(progressText(p)).toBe('Nothing to show')
    expect(progressSub(p)).toBe('Every switch is off. Turn one on below.')
    expect(whereText(p)).toEqual({ before: 'Every switch is off, so nothing shows.' })
  })

  it('all watched, and the end of the list with gaps left', () => {
    const seven = ['iron-man', 'hulk', 'cap', 'iron-man-3', 'loki-s1', 'loki-s2', 'wanda']
    const done = getProgress(list, state(seven))
    expect(done.next).toBeNull()
    expect(done.stats[1].done && done.stats[2].done).toBe(true)
    expect(whereText(done)).toEqual({ before: 'All done: 7 titles watched.' })
    expect(progressSub(done)).toMatch(/^All watched: about 19 h in all\./)

    const gaps = getProgress(list, state(seven.filter((id) => id !== 'hulk')))
    expect(gaps.next).toBeNull()
    expect(whereText(gaps)).toEqual({
      before: 'You reached the end of the list. Some titles above are still unticked.',
    })
  })
})

describe('row text', () => {
  it('says what each title is', () => {
    expect(infoLine(list.byId['iron-man'])).toBe('Movie, 2 May 2008, 2\u00a0h\u00a06\u00a0min')
    expect(infoLine(list.byId['loki-s2'])).toBe('Show, 6 episodes, from 1 July 2013, about\u00a05\u00a0h')
    expect(infoLine(list.byId['loki-s1'])).toBe('Show, 6 episodes, from 1 June 2013')
    expect(infoLine(list.byId.consultant)).toBe('Short film, 13 September 2011, 4\u00a0min')
    expect(infoLine(list.byId['secret-wars'])).toBe('Movie, comes out 17 December 2027')
  })
})
