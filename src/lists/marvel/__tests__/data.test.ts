// The real Marvel list: its size, its two orders and the facts the page leans on.

import { describe, expect, it } from 'vitest'
import { buildList, DEFAULT_SWITCHES, SWITCH_ORDER, type RawList } from '../model'
import { getProgress, type MarvelState } from '../progress'
import { parseState, readFileSettings, serializeState } from '../state'
import raw from '../data/marvel-list-2026-12-23.json'

const list = buildList(raw as RawList, '2026-12-23')
const ids = (items: { id: string }[]) => items.map((t) => t.id)
const state = (over: Partial<MarvelState> = {}): MarvelState => ({
  watched: new Set(),
  order: 'release',
  switches: DEFAULT_SWITCHES,
  ...over,
})

describe('the Marvel list', () => {
  it('has 134 titles, each with a unique id and an exact date', () => {
    expect(list.titles).toHaveLength(134)
    expect(new Set(ids(list.titles)).size).toBe(134)
    for (const t of list.titles) {
      expect(t.id).toMatch(/^[a-z0-9-]+$/)
      expect(t.released).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
    expect(list.titles.filter((t) => t.coming).map((t) => t.id)).toEqual([
      'yfn-spider-man-s2',
      'beyond-the-spider-verse',
      'avengers-secret-wars',
    ])
  })

  it('gives every Marvel Studios movie and live-action show a phase', () => {
    for (const t of list.titles.filter((t) => t.group === 'studios-movie' || t.group === 'studios-series')) {
      expect(t.phase, t.id).toBeGreaterThanOrEqual(1)
    }
  })

  it("follows Marvel's own timeline in story order: 81 titles, from Eyes of Wakanda to VisionQuest", () => {
    const timeline = list.story.slice(0, -1).flatMap((s) => s.items)
    expect(timeline).toHaveLength(81)
    expect(timeline.map((t) => t.timeline)).toEqual(Array.from({ length: 81 }, (_, i) => i + 1))
    expect(timeline[0].id).toBe('eyes-of-wakanda-s1')
    expect(timeline[80].id).toBe('visionquest-s1')
    expect(list.story.map((s) => s.title)).toEqual([
      'Long before Iron Man',
      'Iron Man to The Avengers',
      'The Avengers to Civil War',
      'Civil War to Endgame',
      'After Endgame',
      'The road to Doomsday',
      "Not in Marvel's timeline",
    ])
    expect(ids(list.story[0].items)).toEqual([
      'eyes-of-wakanda-s1',
      'captain-america-first-avenger',
      'one-shot-agent-carter',
      'captain-marvel',
    ])
    expect(ids(list.story[6].items)).toContain('avengers-doomsday')
  })

  it('groups release order by phase, with other studios by date', () => {
    expect(list.release.map((s) => [s.title, s.sub])).toEqual([
      ['Before the MCU', 'Other studios, 2000 to 2007'],
      ['Phase One', 'The Infinity Saga, 2008 to 2012'],
      ['Phase Two', 'The Infinity Saga, 2013 to 2015'],
      ['Phase Three', 'The Infinity Saga, 2016 to 2019'],
      ['Phase Four', 'The Multiverse Saga, 2021 to 2022'],
      ['Phase Five', 'The Multiverse Saga, 2023 to 2025'],
      ['Phase Six', 'The Multiverse Saga, 2025 to 2027'],
    ])
    expect(ids(list.release[1].items.filter((t) => t.group === 'studios-movie'))).toEqual([
      'iron-man',
      'the-incredible-hulk',
      'iron-man-2',
      'thor',
      'captain-america-first-avenger',
      'the-avengers',
    ])
    expect(ids(list.release[1].items)).toContain('x-men-first-class')
    expect(list.release.flatMap((s) => s.items)).toHaveLength(134)
  })

  it('shows the Marvel Studios movies and shows on a first visit: 55 titles', () => {
    const p = getProgress(list, state())
    expect([p.total, p.next?.id]).toEqual([55, 'iron-man'])
    expect(p.stats[0].hidden).toBe(true)
    expect(p.stats[1].meta).toBe('6 movies, about 12 h 24 min. Nothing watched yet.')
    expect(getProgress(list, state({ order: 'story' })).next?.id).toBe('captain-america-first-avenger')
    expect(getProgress(list, state({ switches: [...SWITCH_ORDER] })).total).toBe(131)
  })

  it('keeps ticks in the same shape it reads, and only known ids', () => {
    const s = parseState(
      { watched: ['iron-man', 'nope', 7], order: 'story', switches: ['xmen', 'movies', 'bad'] },
      list,
    )
    expect([...s.watched]).toEqual(['iron-man'])
    expect(s.order).toBe('story')
    expect(s.switches).toEqual(['movies', 'xmen'])
    expect(serializeState(s)).toEqual({ watched: ['iron-man'], order: 'story', switches: ['movies', 'xmen'] })
    expect(parseState(null, list).switches).toEqual(['movies', 'shows'])
    expect(parseState({ watched: [] }, list).order).toBe('release')
    expect(readFileSettings({ order: 'story', switches: ['tv', 'nope'] })).toEqual({ order: 'story', switches: ['tv'] })
    expect(readFileSettings({ order: 'sideways' })).toEqual({})
  })
})
