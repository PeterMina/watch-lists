import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bootdevPath } from '../../lists/bootdev/state'
import { onStored, readStored, writeStored } from '../../shared/storage'
import { recordDays } from '../record'

const STREAK = 'streak-v1'
const BOOT = 'bootdev-log-v1'
const marks = () => (readStored(STREAK) as { days: string[] } | null)?.days ?? []
/** The day and the list of each mark, once: "2026-12-24 boot" */
const days = () => [...new Set(marks().map((m) => m.split(' ').slice(0, 2).join(' ')))]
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
    ['bib', 'holy-bible-v1', { watched: [], last: '' }, { watched: ['50-3'], last: '50' }],
    ['my', 'my-courses-v1', { watched: [] }, { watched: ['a lesson'] }],
    ['my', 'my-courses-v1', { watched: ['a'], tried: [] }, { watched: ['a'], tried: ['a'] }],
    ['my', 'my-courses-v1', { posted: [] }, { posted: ['2026-12-24T10:00:00.000Z'] }],
  ]
  it.each(cases)('%s: %s', (name, key, before, after) => {
    writeStored(key, before, 'cloud')
    writeStored(key, after)
    expect(days()).toEqual([`2026-12-24 ${name}`])
    expect(marks()[0], 'a short code, never what was ticked').toMatch(/^\S+ [a-z]+ [a-z0-9]{1,5}$/)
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
  it('workouts from the app: they have a date of their own, so they are not put down today', () => {
    writeStored('kholysthenics-v1', { at: '', sessions: [] })
    expect(marks()).toEqual([])
  })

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
    writeStored(STREAK, { days: ['2026-12-24 marvel x1'] }, 'cloud') // ticked on my phone
    writeStored('marvel-pace-v1', marvel('iron-man'))
    expect(marks()).toHaveLength(2)
    writeStored('marvel-pace-v1', marvel())
    expect(marks()).toEqual(['2026-12-24 marvel x1'])
  })

  it('my phone ticks the same list offline: its day stays when the laptop takes its own tick back', () => {
    // the phone: the laptop's tick is here already, and I tick another one
    writeStored('marvel-pace-v1', marvel('iron-man'))
    const laptop = marks()
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor'))
    const both = marks()
    expect(both).toHaveLength(2)
    // the laptop took iron-man back, and that reaches the account: only its own mark is gone
    expect(both.filter((m) => !laptop.includes(m))).toHaveLength(1)
  })

  it('a wrong tick, taken back, and the right one: they are two different marks', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'))
    const wrong = marks()
    writeStored('marvel-pace-v1', marvel())
    writeStored('marvel-pace-v1', marvel('thor'))
    expect(marks()).toHaveLength(1)
    expect(marks()).not.toEqual(wrong)
  })

  it('can be taken back in another tab, or after a reload', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'))
    stop()
    stop = recordDays()
    writeStored('marvel-pace-v1', marvel())
    expect(days()).toEqual([])
  })

  it('never takes away today when my phone ticked something too', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'))
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor'), 'cloud') // thor: on my phone
    writeStored(STREAK, { days: [...marks(), '2026-12-24 marvel x1'] }, 'cloud')
    writeStored('marvel-pace-v1', marvel('thor'))
    expect(days()).toHaveLength(1)
  })

  it('never takes away yesterday', () => {
    writeStored('marvel-pace-v1', marvel('iron-man'))
    vi.setSystemTime(new Date('2026-12-25T09:00:00'))
    writeStored('marvel-pace-v1', marvel())
    expect(days()).toEqual(['2026-12-24 marvel'])
  })
})

describe('starting a list again', () => {
  it('an old tick taken off yesterday and ticked again today counts today, on a page left open too', () => {
    writeStored('marvel-pace-v1', marvel('iron-man', 'thor'), 'cloud')
    writeStored('marvel-pace-v1', marvel('thor'))
    vi.setSystemTime(new Date('2026-12-25T09:00:00'))
    writeStored('marvel-pace-v1', marvel('thor', 'iron-man'))
    expect(days()).toEqual(['2026-12-25 marvel'])
  })

  it('cleared, and the same things ticked once more: that counts', () => {
    writeStored('elnaharda-v1', { watched: ['4-14', '4-15'] }, 'cloud') // last year
    writeStored('elnaharda-v1', { watched: [] })
    expect(days()).toEqual([])
    writeStored('elnaharda-v1', { watched: ['4-15'] })
    expect(days()).toEqual(['2026-12-24 nah'])
  })
})

describe('two tabs of one browser', () => {
  it('a switch here, after a file was loaded in the other tab, is still no tick', () => {
    writeStored('marvel-pace-v1', { watched: [], order: 'story' })
    // the other tab writes without an event in this one
    localStorage.setItem('marvel-pace-v1', JSON.stringify(marvel('iron-man', 'thor')))
    writeStored('marvel-pace-v1', { watched: ['iron-man', 'thor'], order: 'release' })
    expect(days()).toEqual([])
  })
})

describe('years of ticks', () => {
  it('keeps one mark for each list of a day that is more than a week ago, so there is always room', () => {
    const old = ['2026-12-01 boot a1', '2026-12-01 boot b2', '2026-12-01 nah c3', '2026-12-02 boot']
    const week = ['2026-12-17 boot a1', '2026-12-17 boot b2']
    writeStored(STREAK, { days: [...old, ...week] }, 'cloud')
    writeStored('marvel-pace-v1', marvel('iron-man'))
    expect(marks().slice(0, 5)).toEqual(['2026-12-01 boot', '2026-12-01 nah', '2026-12-02 boot', ...week])
    expect(marks()).toHaveLength(6)
  })
})

it('stops when asked', () => {
  stop()
  writeStored('marvel-pace-v1', marvel('iron-man'))
  expect(days()).toEqual([])
})
