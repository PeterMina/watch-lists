import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bootdevPath } from '../../lists/bootdev/state'
import { onStored, readStored, writeStored } from '../../shared/storage'
import { recordDays } from '../record'

const STREAK = 'streak-v1'
const BOOT = 'bootdev-log-v1'
const days = () => (readStored(STREAK) as { days: string[] } | null)?.days ?? []
const marvel = (...watched: string[]) => ({ watched })

let stop: () => void
beforeEach(() => {
  vi.setSystemTime(new Date('2026-12-24T21:30:00'))
  localStorage.clear()
  stop = recordDays()
})
afterEach(() => {
  stop()
  vi.useRealTimers()
})

describe('a tick', () => {
  it('puts today down, once for each list', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'))
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor'))
    writeStored('conan-pace-v1', { watched: { 1: true } })
    expect(days()).toEqual(['2026-12-24 conan', '2026-12-24 marvel'])
  })

  it('takes the day of the tick, not of when the page was opened', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'))
    vi.setSystemTime(new Date('2026-12-25T00:05:00'))
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor'))
    expect(days()).toEqual(['2026-12-24 marvel', '2026-12-25 marvel'])
  })

  it('goes to the account like any other change on this page', () => {
    const seen: string[] = []
    const off = onStored((key, from) => seen.push(`${key}:${from}`))
    writeStored('marvel-pace-v1', marvel('iron-man'))
    off()
    expect(seen).toContain(`${STREAK}:page`)
  })

  it('keeps the days that came from the account meanwhile', () => {
    writeStored(STREAK, { days: ['2026-12-23 boot'] }, 'cloud')
    writeStored('marvel-pace-v1', marvel('iron-man'))
    expect(days()).toEqual(['2026-12-23 boot', '2026-12-24 marvel'])
  })
})

describe('what counts on each list', () => {
  const cases: [string, string, object, object][] = [
    ['conan', 'conan-pace-v1', { watched: {} }, { watched: { 1: true } }],
    ['one', 'onepace-log-v1', { watched: [] }, { watched: ['romance-dawn-01'] }],
    ['marvel', 'marvel-pace-v1', { watched: [] }, { watched: ['iron-man'] }],
    ['eng', 'english-lessons-v1', { watched: [], last: '' }, { watched: ['oqrPZN-edPU'], last: 'oqrPZN-edPU' }],
    ['boot', BOOT, { watched: [], path: 'go' }, { watched: ['learn-git/setup'], path: 'go' }],
    ['bri', 'brilliant-log-v1', { watched: [], last: '' }, { watched: ['thinking-in-python'], last: 'python' }],
    ['nah', 'elnaharda-v1', { watched: [] }, { watched: ['4-15'] }],
    ['my', 'my-courses-v1', { watched: [] }, { watched: ['a lesson'] }],
    ['my', 'my-courses-v1', { watched: ['a'], tried: [] }, { watched: ['a'], tried: ['a'] }],
    ['my', 'my-courses-v1', { posted: [] }, { posted: ['2026-12-24T10:00:00.000Z'] }],
  ]
  it.each(cases)('%s: %s', (name, key, before, after) => {
    writeStored(key, before, 'cloud')
    writeStored(key, after)
    expect(days()).toEqual([`2026-12-24 ${name}`])
    expect(JSON.stringify(readStored(STREAK)), 'only the list, never what was ticked').not.toContain('lesson')
  })

  it('Deepstash: a finished book counts, taking one from the shelf or adding one does not', () => {
    const DEEP = 'deepstash-log-v1'
    const shelf = { finished: [], reading: [], last: '', added: ['The Hobbit'] }
    writeStored(DEEP, shelf)
    writeStored(DEEP, { ...shelf, reading: ['291597'], last: '291597' })
    expect(days()).toEqual([])
    writeStored(DEEP, { ...shelf, finished: ['291597'] })
    expect(days()).toEqual(['2026-12-24 deep'])
  })
})

describe('what does not count', () => {
  it('switches, tags and the path you choose', () => {
    writeStored(BOOT, { watched: ['learn-git/setup'], path: 'go' }, 'cloud')
    writeStored(BOOT, { watched: ['learn-git/setup'], path: 'data' })
    writeStored('marvel-pace-v1', { watched: [], order: 'story' })
    expect(days()).toEqual([])
  })

  it('an untick, and clearing', () => {
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor'), 'cloud')
    writeStored('marvel-pace-v1', marvel('thor'))
    writeStored('marvel-pace-v1', marvel())
    expect(days()).toEqual([])
  })

  it('unticking one lesson of a finished chapter, although the others are then written down one by one', () => {
    const chapter = bootdevPath.steps.flatMap((s) => s.items).find((i) => i.lessons.length > 3)!
    writeStored(BOOT, { watched: [chapter.id], path: 'go' }, 'cloud')
    writeStored(BOOT, { watched: chapter.lessons.slice(1).map((l) => l.id), path: 'go' })
    expect(days()).toEqual([])
    writeStored(BOOT, { watched: [chapter.id], path: 'go' })
    expect(days(), 'and putting it back is no new lesson').toEqual([])
  })

  it("an untick today, on a page left open since yesterday's ticks", () => {
    writeStored('marvel-pace-v1', marvel('iron-man'))
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor'))
    vi.setSystemTime(new Date('2026-12-25T09:00:00'))
    writeStored('marvel-pace-v1', marvel('iron-man'))
    expect(days()).toEqual(['2026-12-24 marvel'])
  })

  it('ticks that come from the account', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'), 'cloud')
    expect(days()).toEqual([])
  })

  it('ticks that come from a file', () => {
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor'), 'page', { fromFile: true })
    expect(days()).toEqual([])
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor', 'the-incredible-hulk'))
    expect(days(), 'but the next tick does').toHaveLength(1)
  })
})

describe('a tick by mistake', () => {
  it('unticked again: today does not count', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'), 'cloud')
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor'))
    expect(days()).toHaveLength(1)
    writeStored('marvel-pace-v1', marvel('iron-man'))
    expect(days()).toEqual([])
  })

  it('unticked by mistake and ticked again: nothing new was done', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'), 'cloud')
    writeStored('marvel-pace-v1', marvel())
    writeStored('marvel-pace-v1', marvel('iron-man'))
    expect(days()).toEqual([])
  })

  it('today stays while another tick of today is still there', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'))
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor'))
    writeStored('marvel-pace-v1', marvel('thor'))
    expect(days()).toHaveLength(1)
  })

  it('never takes away a day that was already there', () => {
    writeStored(STREAK, { days: ['2026-12-24 marvel'] }, 'cloud') // ticked on my phone
    writeStored('marvel-pace-v1', marvel('iron-man'))
    writeStored('marvel-pace-v1', marvel())
    expect(days()).toEqual(['2026-12-24 marvel'])
  })

  it('never takes away today when my phone ticked something too', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'))
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor'), 'cloud') // thor: on my phone
    writeStored('marvel-pace-v1', marvel('thor'))
    writeStored('marvel-pace-v1', marvel())
    expect(days()).toHaveLength(1)
  })

  it('never takes away yesterday', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'))
    vi.setSystemTime(new Date('2026-12-25T09:00:00'))
    writeStored('marvel-pace-v1', marvel())
    expect(days()).toEqual(['2026-12-24 marvel'])
  })
})

it('stops when asked', () => {
  stop()
  writeStored('marvel-pace-v1', marvel('iron-man'))
  expect(days()).toEqual([])
})
