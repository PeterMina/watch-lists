import { describe, expect, it } from 'vitest'
import { LISTS as PAGES } from '../../lists/registry'
import { dayBefore, LISTS, streakOf, weekOf } from '../model'
import { parseState } from '../state'

const TODAY = '2026-12-24'
/** Something ticked on Boot.dev on each of these days */
const on = (...days: string[]) => days.map((d) => `${d} boot`)
/** `n` days in a row, ending on this day */
function run(last: string, n: number) {
  const days = [last]
  while (days.length < n) days.push(dayBefore(days[days.length - 1]))
  return on(...days)
}

describe('days in a row', () => {
  it('starts at 0', () => {
    expect(streakOf([], TODAY)).toMatchObject({ now: 0, longest: 0, today: false })
  })

  it('counts today as soon as something is ticked', () => {
    expect(streakOf(on(TODAY), TODAY)).toMatchObject({ now: 1, longest: 1, today: true })
    expect(streakOf(run(TODAY, 5), TODAY)).toMatchObject({ now: 5, today: true })
  })

  it('is still alive the whole day after the last tick', () => {
    expect(streakOf(run('2026-12-23', 12), TODAY)).toMatchObject({ now: 12, longest: 12, today: false })
  })

  it('is over after one whole day with nothing', () => {
    expect(streakOf(run('2026-12-22', 12), TODAY)).toMatchObject({ now: 0, longest: 12, today: false })
  })

  it('keeps the longest one, also when it was long ago', () => {
    const marks = [...run('2026-11-30', 9), ...run(TODAY, 3)]
    expect(streakOf(marks, TODAY)).toMatchObject({ now: 3, longest: 9 })
  })

  it('many ticks on one list are one colour in the strip', () => {
    const { strip, now } = streakOf([`${TODAY} boot`, `${TODAY} boot a1`, `${TODAY} boot b2`, `${TODAY} nah c3`], TODAY)
    expect(strip[13].lists).toEqual(['boot', 'nah'])
    expect(now).toBe(1)
  })

  it('many lists on one day are one day', () => {
    expect(streakOf([`${TODAY} boot`, `${TODAY} nah`, `${TODAY} eng`], TODAY)).toMatchObject({ now: 1, longest: 1 })
  })

  it('goes over the end of a month, a year and a leap day', () => {
    expect(streakOf(run('2027-01-03', 10), '2027-01-03').now).toBe(10)
    expect(dayBefore('2027-01-01')).toBe('2026-12-31')
    expect(dayBefore('2028-03-01')).toBe('2028-02-29')
    expect(dayBefore('2027-03-01')).toBe('2027-02-28')
  })

  it('goes over every day of ten years, also when the clocks change', () => {
    let day = '2036-12-31'
    const seen = new Set([day])
    while (day > '2027-01-01') seen.add((day = dayBefore(day)))
    expect(seen.size).toBe(3653)
  })

  it('a day after today (a wrong clock on another device) never counts', () => {
    const marks = [...run(TODAY, 2), ...on('2026-12-25', '2026-12-26', '2026-12-27')]
    expect(streakOf(marks, TODAY)).toMatchObject({ now: 2, longest: 2 })
  })
})

describe('the strip', () => {
  it('is the last 14 days, today at the end', () => {
    const { strip } = streakOf([], TODAY)
    expect(strip).toHaveLength(14)
    expect([strip[0].day, strip[13].day]).toEqual(['2026-12-11', TODAY])
    // 24 December 2026 is a Thursday
    expect(strip.map((d) => d.letter).join('')).toBe('FSSMTWTFSSMTWT')
  })

  it('has the lists of each day, always in the same order', () => {
    const marks = ['2026-12-23 nah', '2026-12-23 conan', '2026-12-23 boot', `${TODAY} eng`]
    const { strip } = streakOf(marks, TODAY)
    expect(strip[12].lists).toEqual(['conan', 'boot', 'nah'])
    expect(strip[13].lists).toEqual(['eng'])
    expect(strip[11].lists).toEqual([])
  })

  it('knows a missed day from the days before the first tick', () => {
    const { strip } = streakOf(on('2026-12-20', '2026-12-22'), TODAY)
    const kinds = strip.map((d) => (d.lists.length ? 'x' : d.early ? '.' : 'o')).join('')
    expect(kinds).toBe('.........xoxoo')
  })
})

describe('what is stored', () => {
  it('drops what is not a day and a list', () => {
    const good = [`${TODAY} boot`, `${TODAY} boot a1`]
    const days = [
      ...good,
      'boot',
      TODAY,
      `${TODAY} `,
      `${TODAY} Boot`,
      `${TODAY} boot a1 b2`,
      '2026-02-30 boot',
      7,
      null,
    ]
    expect(parseState({ days })).toEqual({ days: good })
    for (const bad of [null, 5, 'x', {}, { days: {} }]) expect(parseState(bad)).toEqual({ days: [] })
  })

  it('keeps a list this page has never heard of: a newer page may know it', () => {
    const days = [`${TODAY} chess`]
    expect(parseState({ days })).toEqual({ days })
    expect(streakOf(days, TODAY)).toMatchObject({ now: 1, today: true })
  })

  it('always gives the same answer, whatever the order, and each mark once', () => {
    const days = [`${TODAY} nah`, '2026-12-01 boot', `${TODAY} boot`, `${TODAY} nah`]
    expect(parseState({ days })).toEqual({ days: ['2026-12-01 boot', `${TODAY} boot`, `${TODAY} nah`] })
  })

  it('never grows past what the account can hold: the oldest days go first', () => {
    const days: string[] = []
    let day = '2060-01-01'
    while (days.length < 20_000) {
      days.push(`${day} abcdefghijkl zzzzz`, `${day} abcdefghijkl zzzzy`)
      day = dayBefore(day)
    }
    const kept = parseState({ days })
    expect(JSON.stringify(kept).length).toBeLessThan(200_000)
    expect(kept.days.at(-1)).toBe('2060-01-01 abcdefghijkl zzzzz')
  })
})

describe('the last seven days of a group', () => {
  const week = (...did: string[]) => weekOf(new Set(did), '2026-12-20', TODAY)

  it('ends on today, and today is still open while nothing is done', () => {
    // 18 and 19 December are before my first tick ever
    expect(week('2026-12-21', '2026-12-23')).toEqual(['early', 'early', 'no', 'yes', 'no', 'yes', 'open'])
    expect(week(TODAY).at(-1)).toBe('yes')
  })

  it('a day with something on it counts, also before the first tick: a workout has its own date', () => {
    expect(week('2026-12-18')[0]).toBe('yes')
    expect(week('2026-12-17')).not.toContain('yes')
  })
})

it('every list of the site has a short name here, and it is its own', () => {
  expect(
    Object.values(LISTS)
      .map((l) => l.page)
      .sort(),
  ).toEqual(PAGES.map((l) => l.id).sort())
})
