// Checks on the real list of episodes: every day of the year has its own, and nothing is there twice.

import { describe, expect, it } from 'vitest'
import { shift } from '../calendar'
import {
  alsoOn,
  countIn,
  datesOf,
  DAYS,
  episodeOn,
  isKnown,
  MONTHS,
  MOVING,
  movingDates,
  videoLink,
  videosOf,
} from '../model'

const names = (month: number, day: number) => episodeOn({ year: 1743, month, day })?.names

describe('the list', () => {
  it('has an episode for each of the 365 days, and 18 for days that move', () => {
    expect(MONTHS.map((m) => m.days.length)).toEqual([...Array(12).fill(30), 5])
    expect(DAYS).toHaveLength(365)
    expect(MOVING).toHaveLength(18)
  })

  it('never uses a video or a tick id twice', () => {
    const all = [...DAYS, ...MOVING]
    const videos = all.flatMap(videosOf).map((v) => v.video)
    expect(new Set(videos).size).toBe(videos.length)
    expect(new Set(all.map((e) => e.id)).size).toBe(all.length)
  })

  it('has a good link and length for every video', () => {
    for (const e of [...DAYS, ...MOVING]) {
      for (const v of videosOf(e)) {
        expect(v.video, e.id).toMatch(/^[\w-]{11}$/)
        expect(v.seconds, e.id).toBeGreaterThan(400)
        expect(v.seconds, e.id).toBeLessThan(3600)
      }
    }
    expect(videoLink(DAYS[0])).toBe('https://www.youtube.com/watch?v=6oChOYuO0sA')
  })

  it('has both videos of a day that has two', () => {
    const on = (month: number, day: number) => videosOf(episodeOn({ year: 1743, month, day })!).map((v) => v.video)
    expect(on(4, 15)).toEqual(['UBahuka7Q7o', 'MFFARApxBMM'])
    expect(on(4, 16)).toEqual(['hfnW-fzStRI'])
    expect(on(3, 25)).toEqual([expect.any(String), 'BG7LtI79XSw']) // أبو سيفين, from the first run in 2011
    expect(DAYS.filter((d) => videosOf(d).length === 2)).toHaveLength(23)
    expect(MOVING.filter((e) => videosOf(e).length > 1)).toEqual([])
  })

  it('opens the clearer copy of a talk, when there surely is one', () => {
    const on = (month: number, day: number) => videosOf(episodeOn({ year: 1743, month, day })!).map((v) => v.video)
    expect(on(4, 17)).toEqual(['mzq6NwANTpM'])
    expect(on(3, 25)).toEqual(['YPbj525M9pw', 'BG7LtI79XSw']) // the second talk of the day stays
    expect(MOVING.find((e) => e.id === 'easter')?.video).toBe('SqGy0hnmAwE')
    // no clearer copy, or one that is not surely the same talk: the old one stays
    expect(on(4, 16)).toEqual(['hfnW-fzStRI'])
    expect(on(11, 5)).toEqual(['6O0jGNFUWHs'])
    expect(on(7, 28)).toEqual(['n4rYMvyrWR0', 'VInP620RTDk'])
  })

  it('never offers the same recording twice: copies differ by up to two minutes, for the opening and the ending', () => {
    for (const d of DAYS) {
      const [first, second] = videosOf(d)
      if (second) expect(Math.abs(first.seconds - second.seconds), d.id).toBeGreaterThan(120)
    }
  })

  it('says who each day remembers, except the one video with nothing written under it', () => {
    expect(DAYS.filter((d) => d.names.length === 0).map((d) => d.id)).toEqual(['7-13'])
    for (const d of DAYS) {
      for (const n of d.names) {
        expect(n, d.id).toMatch(/^[\u0600-\u06ff ()،:]+$/) // Arabic only, numbers too: no links, tags or English
        expect(n, d.id).not.toMatch(/برنامج|حلقة|^و(استشهاد|نياحة|تذكار)|ـ(?![٠-٩])/)
      }
      expect(new Set(d.names).size, d.id).toBe(d.names.length)
    }
  })

  it('puts the right day in the right place', () => {
    expect(names(1, 1)).toEqual(['عيد النيروز، رأس السنة القبطية'])
    expect(names(4, 15)).toEqual([
      'نياحة القديس غريغوريوس الأرمني',
      'نياحة القديس لوكاس العمودي',
      'نياحة القديس حزقيال من أرمنت',
    ])
    expect(names(4, 29)).toEqual(['عيد الميلاد المجيد'])
    expect(names(5, 11)).toEqual(['عيد الظهور الإلهي (الغطاس المجيد)'])
    expect(names(8, 30)?.[0]).toContain('مارمرقس الرسول')
    expect(names(12, 13)).toEqual(['عيد التجلي المجيد'])
  })

  it('keeps an Easter episode off the plain day it was first shown on', () => {
    expect(names(7, 29)).toEqual(['عيد البشارة المجيد']) // not سبت لعازر of 2012
    expect(names(8, 9)).toEqual(['نياحة القس زوسيما الراهب']) // not the Tuesday after Easter 2012
  })

  it('writes the number of a Pope the same way every time', () => {
    expect(names(2, 23)?.[0]).toBe('نياحة البابا يوساب الأول، البطريرك الـ٥٢')
    expect(names(4, 1)?.[0]).toBe('نياحة البابا يؤانس الثالث، البطريرك الـ٤٠')
  })
})

describe('6 النسيء', () => {
  it('comes once in four years, and has no episode', () => {
    expect(episodeOn({ year: 1743, month: 13, day: 5 })?.id).toBe('13-5')
    expect(episodeOn({ year: 1743, month: 13, day: 6 })).toBeUndefined()
  })
})

describe('the days that move', () => {
  it('have their dates for this Coptic year, in order', () => {
    expect(movingDates(1743).map((e) => [e.id, e.date])).toEqual([
      ['new-year', '2027-01-01'],
      ['nineveh', '2027-02-22'],
      ['great-lent', '2027-03-08'],
      ['lazarus', '2027-04-24'],
      ['palm-sunday', '2027-04-25'],
      ['holy-monday', '2027-04-26'],
      ['holy-tuesday', '2027-04-27'],
      ['holy-wednesday', '2027-04-28'],
      ['covenant-thursday', '2027-04-29'],
      ['good-friday', '2027-04-30'],
      ['bright-saturday', '2027-05-01'],
      ['easter', '2027-05-02'],
      ['sham-el-nessim', '2027-05-03'],
      ['easter-tuesday', '2027-05-04'],
      ['thomas-sunday', '2027-05-09'],
      ['ascension', '2027-06-10'],
      ['pentecost', '2027-06-20'],
      ['apostles-fast', '2027-06-21'],
    ])
  })

  it('are on the days they were first shown, in 2012', () => {
    const in2012 = new Map(movingDates(1728).map((e) => [e.id, e.date]))
    expect(in2012.get('nineveh')).toBe('2012-02-06')
    expect(in2012.get('lazarus')).toBe('2012-04-07')
    expect(in2012.get('holy-wednesday')).toBe('2012-04-11')
    expect(in2012.get('easter')).toBe('2012-04-15')
    expect(in2012.get('pentecost')).toBe('2012-06-03')
  })

  it('add Christmas on 28 كيهك after a leap year, when that is 7 January', () => {
    const on = (year: number, day: number) => alsoOn({ year, month: 4, day }).map((e) => e.id)
    expect(on(1744, 28)).toEqual(['4-29'])
    expect(on(1743, 28)).toEqual([])
    expect(on(1744, 29)).toEqual([])
  })

  it('show up on their day, next to its own episode', () => {
    const easter = { year: 1743, month: 8, day: 24 }
    expect(alsoOn(easter).map((e) => e.id)).toEqual(['easter'])
    expect(alsoOn(shift(easter, 1)).map((e) => e.id)).toEqual(['sham-el-nessim'])
    expect(alsoOn({ year: 1743, month: 4, day: 23 }).map((e) => e.id)).toEqual(['new-year'])
    expect(alsoOn({ year: 1743, month: 4, day: 15 })).toEqual([])
  })
})

describe('counting and dates', () => {
  it('counts the ticks of a month', () => {
    expect(countIn(MONTHS[3].days, new Set(['4-1', '4-15', '5-1', 'easter']))).toBe(2)
  })

  it('gives each day of a month its everyday date', () => {
    const dates = datesOf(1743, 4)
    expect(dates).toHaveLength(30)
    expect([dates[0], dates[14], dates[29]]).toEqual(['2026-12-10', '2026-12-24', '2027-01-08'])
    expect(datesOf(1743, 13)).toHaveLength(6)
  })

  it('knows its own tick ids only', () => {
    expect(isKnown('4-15')).toBe(true)
    expect(isKnown('easter')).toBe(true)
    expect(isKnown('4-31')).toBe(false)
    expect(isKnown('13-6')).toBe(false)
    expect(isKnown(415)).toBe(false)
  })
})
