// The Coptic calendar: which day is today, and when the days that move with Easter fall.

import { afterEach, describe, expect, it, vi } from 'vitest'
import { copticOf, daysIn, easterOf, isoOf, plusDays, sameDay, shift } from '../calendar'

const on = (iso: string) => copticOf(new Date(`${iso}T12:00:00`))

afterEach(() => vi.unstubAllEnvs())

describe('the Coptic day of a date', () => {
  it.each([
    ['2026-09-10', 1742, 13, 5],
    ['2026-09-11', 1743, 1, 1],
    ['2026-12-24', 1743, 4, 15],
    ['2027-01-07', 1743, 4, 29],
    ['2027-01-19', 1743, 5, 11],
    // 1743 is a leap year: النسيء has a sixth day, and the new year starts a day later
    ['2027-09-11', 1743, 13, 6],
    ['2027-09-12', 1744, 1, 1],
    ['2028-01-08', 1744, 4, 29],
    ['2028-02-29', 1744, 6, 21],
    ['2028-09-11', 1745, 1, 1],
  ])('%s', (iso, year, month, day) => {
    expect(on(iso)).toEqual({ year, month, day })
  })

  it('agrees with the calendar built into the browser, every day for 30 years', () => {
    const its = new Intl.DateTimeFormat('en-u-ca-coptic', { day: 'numeric', month: 'numeric', year: 'numeric' })
    for (let i = 0; i < 30 * 366; i++) {
      const date = new Date(2020, 0, 1 + i, 12)
      const { year, month, day } = copticOf(date)
      const parts = its.formatToParts(date)
      const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
      expect([year, month, day], date.toDateString()).toEqual([part('year'), part('month'), part('day')])
    }
  })

  it('changes at midnight where you are, not in London', () => {
    vi.stubEnv('TZ', 'Pacific/Auckland')
    expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(-780)
    expect(copticOf(new Date(2026, 11, 24, 0, 5))).toEqual({ year: 1743, month: 4, day: 15 })
    expect(copticOf(new Date(2026, 11, 24, 23, 55))).toEqual({ year: 1743, month: 4, day: 15 })
  })
})

describe('moving between days', () => {
  it('knows how long a month is', () => {
    expect(daysIn(1743, 4)).toBe(30)
    expect(daysIn(1742, 13)).toBe(5)
    expect(daysIn(1743, 13)).toBe(6)
  })

  it('goes over the end of a month and of a year, both ways', () => {
    expect(shift({ year: 1743, month: 4, day: 30 }, 1)).toEqual({ year: 1743, month: 5, day: 1 })
    expect(shift({ year: 1743, month: 5, day: 1 }, -1)).toEqual({ year: 1743, month: 4, day: 30 })
    expect(shift({ year: 1743, month: 13, day: 6 }, 1)).toEqual({ year: 1744, month: 1, day: 1 })
    expect(shift({ year: 1743, month: 1, day: 1 }, -1)).toEqual({ year: 1742, month: 13, day: 5 })
  })

  it('gives the everyday date of a Coptic day', () => {
    expect(isoOf({ year: 1743, month: 4, day: 15 })).toBe('2026-12-24')
    expect(isoOf({ year: 1743, month: 4, day: 23 })).toBe('2027-01-01')
  })

  it('compares days', () => {
    expect(sameDay({ year: 1743, month: 4, day: 15 }, { year: 1743, month: 4, day: 15 })).toBe(true)
    expect(sameDay({ year: 1743, month: 4, day: 15 }, { year: 1744, month: 4, day: 15 })).toBe(false)
  })
})

describe('Easter', () => {
  it.each([
    [2024, '2024-05-05'],
    [2025, '2025-04-20'],
    [2026, '2026-04-12'],
    [2027, '2027-05-02'],
    [2028, '2028-04-16'],
    [2030, '2030-04-28'],
  ])('of %i', (year, iso) => {
    expect(easterOf(year)).toBe(iso)
  })

  it('days around it', () => {
    expect(plusDays('2027-05-02', -69)).toBe('2027-02-22')
    expect(plusDays('2027-05-02', 39)).toBe('2027-06-10')
    expect(plusDays('2026-12-31', 1)).toBe('2027-01-01')
  })
})
