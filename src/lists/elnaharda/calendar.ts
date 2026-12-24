// The Coptic calendar: twelve months of 30 days, then النسيء with 5, or 6 in a leap year.
// Days are counted as whole numbers, so no time zone can move a date.

export interface CopticDay {
  year: number
  /** 1 (توت) to 13 (النسيء) */
  month: number
  day: number
}

const DAY = 86_400_000
/** Days from 1 January 1970 to a date written as YYYY-MM-DD. */
const numberOf = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY
const isoFrom = (number: number) => new Date(number * DAY).toISOString().slice(0, 10)

/** 1 توت of the year 1. Every fourth year (3, 7, … 1743) is a day longer. */
const EPOCH = numberOf('2026-09-11') - 365 * 1742 - Math.floor(1743 / 4)
const newYear = (year: number) => EPOCH + 365 * (year - 1) + Math.floor(year / 4)

export const daysIn = (year: number, month: number) => (month < 13 ? 30 : year % 4 === 3 ? 6 : 5)

const numberOfCoptic = ({ year, month, day }: CopticDay) => newYear(year) + 30 * (month - 1) + day - 1

function copticFrom(number: number): CopticDay {
  let year = Math.floor((number - EPOCH) / 365.25) + 1
  while (newYear(year) > number) year--
  while (newYear(year + 1) <= number) year++
  const left = number - newYear(year)
  return { year, month: Math.floor(left / 30) + 1, day: (left % 30) + 1 }
}

/** The Coptic day it is, by the clock of whoever is looking. */
export const copticOf = (date: Date) => copticFrom(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY)

/** The everyday date of a Coptic day, as YYYY-MM-DD. */
export const isoOf = (day: CopticDay) => isoFrom(numberOfCoptic(day))

export const shift = (day: CopticDay, by: number) => copticFrom(numberOfCoptic(day) + by)

/** How many days after `a` is `b`? */
export const daysBetween = (a: CopticDay, b: CopticDay) => numberOfCoptic(b) - numberOfCoptic(a)

export const sameDay = (a: CopticDay, b: CopticDay) => daysBetween(a, b) === 0

export const plusDays = (iso: string, days: number) => isoFrom(numberOf(iso) + days)

/** Orthodox Easter, by Meeus's rule for the Julian calendar. The 13 days hold until the year 2100. */
export function easterOf(year: number): string {
  const d = (19 * (year % 19) + 15) % 30
  const e = (2 * (year % 4) + 4 * (year % 7) - d + 34) % 7
  const march = d + e + 114
  return isoFrom(Date.UTC(year, Math.floor(march / 31) - 1, (march % 31) + 1 + 13) / DAY)
}
