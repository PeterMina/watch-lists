// Puts today down when I tick something, on any list.
// Every page saves its ticks through writeStored, so this one listener hears them all.

import * as bootdev from '../lists/bootdev/state'
import * as brilliant from '../lists/brilliant/state'
import * as conan from '../lists/conan/state'
import * as courses from '../lists/courses/state'
import * as deepstash from '../lists/deepstash/state'
import * as elnaharda from '../lists/elnaharda/state'
import * as english from '../lists/english/state'
import * as marvel from '../lists/marvel/state'
import * as onePace from '../lists/one-pace/state'
import { isoDay } from '../shared/format'
import { onStored, readStored, writeStored } from '../shared/storage'
import { isListKey, type ListKey } from '../sync/lists'
import type { StreakList } from './model'
import { markOf, parseState, STORAGE_KEY } from './state'

/** For each list: its short name, and what I've done on it, one id for each tick. */
const DONE: Record<Exclude<ListKey, typeof STORAGE_KEY>, [StreakList, (stored: unknown) => Iterable<string>]> = {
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
}

interface Seen {
  day: string
  /** What was ticked before today's own ticks on this page */
  before: Set<string>
  /** This page put today down, and nothing from elsewhere has come in since: it may take it back */
  mine: boolean
}

/** Starts listening. Returns a function that stops it. */
export function recordDays(): () => void {
  const seen = new Map<ListKey, Seen>()

  return onStored((key, from, { before, fromFile }) => {
    if (!isListKey(key) || key === STORAGE_KEY) return
    const [name, doneIn] = DONE[key]
    const now = [...doneIn(readStored(key))]
    const day = isoDay()
    let s = seen.get(key)
    if (s?.day !== day) seen.set(key, (s = { day, before: new Set(doneIn(before)), mine: false }))

    if (from === 'cloud' || fromFile) {
      // not ticked here: my own ticks count from this point
      now.forEach((id) => s.before.add(id))
      s.mine = false
      return
    }
    const mark = markOf(day, name)
    const { days } = parseState(readStored(STORAGE_KEY))
    const isDown = days.includes(mark)
    const isNew = now.some((id) => !s.before.has(id))
    if (isNew && !isDown) {
      s.mine = true
      writeStored(STORAGE_KEY, parseState({ days: [...days, mark] }))
    } else if (!isNew && isDown && s.mine) {
      // a tick by mistake, taken back
      s.mine = false
      writeStored(STORAGE_KEY, { days: days.filter((d) => d !== mark) })
    }
  })
}
