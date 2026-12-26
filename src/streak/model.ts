// How many days in a row, and the last two weeks to draw. Everything comes from the marks, so nothing can
// go out of step: no count is ever stored.

/** The lists in the order of the home page, each with its colour in the strip. The short names are saved. `onlyMe`:
 * anyone else doesn't get its name. */
export const LISTS = {
  conan: { name: 'Conan Pace', color: '#162447' },
  one: { name: 'One Pace Log', color: '#d6402b' },
  marvel: { name: 'Marvel Pace', color: '#ffde00' },
  eng: { name: 'English Log', color: '#7b1a3a' },
  boot: { name: 'Boot.dev Log', color: '#f59f0a' },
  bri: { name: 'Brilliant Log', color: '#8a5cf6' },
  deep: { name: 'Deepstash Log', color: '#f2a3b6' },
  my: { name: 'My Courses', color: '#b99a45' },
  khol: { name: 'Kholysthenics', color: '#1f5fb3' },
  nah: { name: 'النهاردة', color: '#a3161f' },
  bib: { name: 'الكتاب المقدس', color: '#1d8a63', onlyMe: true },
} as const
export type StreakList = keyof typeof LISTS
const ORDER = Object.keys(LISTS)

export interface StripDay {
  day: string
  /** M, T, W… */
  letter: string
  /** The lists something was ticked on */
  lists: string[]
  /** Before the first tick ever: not a missed day */
  early: boolean
}

const time = (day: string) => Date.parse(`${day}T00:00Z`)
/** `n` days before this one ("2027-01-01", 1 -> "2026-12-31"). Counted in UTC, where every day has 24 hours. */
export const daysBefore = (day: string, n: number) => new Date(time(day) - n * 86_400_000).toISOString().slice(0, 10)
export const dayBefore = (day: string) => daysBefore(day, 1)

const STRIP = 14

export function streakOf(marks: readonly string[], today: string) {
  const lists = new Map<string, Set<string>>()
  for (const mark of marks) {
    const [day, list] = mark.split(' ')
    if (day <= today) lists.set(day, (lists.get(day) ?? new Set()).add(list))
  }
  /** Days in a row, ending on this one */
  const runTo = (last: string) => {
    let n = 0
    for (let day = last; lists.has(day); day = dayBefore(day)) n++
    return n
  }

  let longest = 0
  let run = 0
  let previous = ''
  for (const day of [...lists.keys()].sort()) {
    run = previous === dayBefore(day) ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = day
  }

  const first = [...lists.keys()].sort()[0] ?? today
  const strip: StripDay[] = []
  for (let day = today; strip.length < STRIP; day = dayBefore(day))
    strip.unshift({
      day,
      letter: 'SMTWTFS'[new Date(time(day)).getUTCDay()],
      lists: [...(lists.get(day) ?? [])].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)),
      early: day < first,
    })

  const done = lists.has(today)
  return { now: runTo(done ? today : dayBefore(today)), longest, today: done, strip }
}
