// Puts today down when I tick something, on any list.
// Every page saves its ticks through writeStored, so this one listener hears them all.

import * as bible from '../lists/bible/state'
import * as bootdev from '../lists/bootdev/state'
import * as brilliant from '../lists/brilliant/state'
import * as conan from '../lists/conan/state'
import * as courses from '../lists/courses/state'
import * as deepstash from '../lists/deepstash/state'
import * as elnaharda from '../lists/elnaharda/state'
import * as english from '../lists/english/state'
import * as kholysthenics from '../lists/kholysthenics/state'
import * as marvel from '../lists/marvel/state'
import * as onePace from '../lists/one-pace/state'
import { isoDay } from '../shared/format'
import { onStored, readStored, writeStored } from '../shared/storage'
import { isListKey, type ListKey } from '../sync/lists'
import { daysBefore, type StreakList } from './model'
import { markOf, parseState, shorten, STORAGE_KEY } from './state'

/** The lists I tick. A workout has a date of its own, so the streak reads that instead (see Streak.tsx). */
type TickedKey = Exclude<ListKey, typeof STORAGE_KEY | typeof kholysthenics.STORAGE_KEY>
const isTicked = (key: string): key is TickedKey =>
  isListKey(key) && key !== STORAGE_KEY && key !== kholysthenics.STORAGE_KEY

/** For each list: its short name, and what I've done on it, one id for each tick. */
const DONE: Record<TickedKey, [StreakList, (stored: unknown) => Iterable<string>]> = {
  [conan.STORAGE_KEY]: ['conan', (v) => conan.parseState(v).watched],
  [onePace.STORAGE_KEY]: ['one', (v) => onePace.parseState(v).watched],
  [marvel.STORAGE_KEY]: ['marvel', (v) => marvel.parseState(v).watched],
  [english.STORAGE_KEY]: ['eng', (v) => english.parseState(v).watched],
  [bootdev.STORAGE_KEY]: ['boot', bootdev.doneIds],
  [brilliant.STORAGE_KEY]: ['bri', (v) => brilliant.parseState(v).watched],
  // a finished book: taking one from the shelf is only a plan
  [deepstash.STORAGE_KEY]: ['deep', (v) => deepstash.parseState(v).finished],
  // a lesson, a lesson practiced, and a video posted
  [courses.STORAGE_KEY]: [
    'my',
    (v) => {
      const s = courses.parseState(v)
      return [...s.watched, ...[...s.tried].map((id) => `tried ${id}`), ...s.posted]
    },
  ],
  [elnaharda.STORAGE_KEY]: ['nah', (v) => elnaharda.parseState(v).watched],
  [bible.STORAGE_KEY]: ['bib', (v) => bible.parseState(v).watched],
}

/** Starts listening. Returns a function that stops it. */
export function recordDays(): () => void {
  /** What was unticked here today and had been ticked before today: ticking it again is nothing new */
  const old = new Set<string>()
  let oldDay = ''

  return onStored((key, from, { before, fromFile }) => {
    // what comes from the account was put down where it was ticked
    if (from === 'cloud' || fromFile || !isTicked(key)) return
    const [list, doneIn] = DONE[key]
    const was = new Set(doneIn(before))
    const now = new Set(doneIn(readStored(key)))
    const ticked = [...now].filter((id) => !was.has(id))
    const unticked = [...was].filter((id) => !now.has(id))
    if (!ticked.length && !unticked.length) return

    const day = isoDay()
    if (day !== oldDay) old.clear()
    oldDay = day
    const { days } = parseState(readStored(STORAGE_KEY))
    const marks = new Set(days)
    for (const id of unticked) if (!marks.delete(markOf(day, list, id))) old.add(`${list} ${id}`)
    // cleared: from here the list starts again
    if (!now.size && unticked.length > 1) for (const o of old) if (o.startsWith(`${list} `)) old.delete(o)
    for (const id of ticked) if (!old.delete(`${list} ${id}`)) marks.add(markOf(day, list, id))

    if (marks.size !== days.length || days.some((m) => !marks.has(m)))
      writeStored(STORAGE_KEY, shorten(marks, daysBefore(day, 7)))
  })
}
