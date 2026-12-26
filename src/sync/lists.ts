// The lists that sync with the account, and what sync needs to know about each one.

import * as bible from '../lists/bible/state'
import * as bootdev from '../lists/bootdev/state'
import * as brilliant from '../lists/brilliant/state'
import * as conan from '../lists/conan/state'
import * as courses from '../lists/courses/state'
import * as deepstash from '../lists/deepstash/state'
import * as elnaharda from '../lists/elnaharda/state'
import * as english from '../lists/english/state'
import * as kholysthenics from '../lists/kholysthenics/state'
import { mergeTraining, parseTraining, type Training } from '../lists/kholysthenics/training'
import * as marvel from '../lists/marvel/state'
import * as onePace from '../lists/one-pace/state'
import * as streak from '../streak/state'
import { mergeFields, mergeSetting, mergeTickMap } from './merge'

export const LIST_KEYS = [
  conan.STORAGE_KEY,
  onePace.STORAGE_KEY,
  marvel.STORAGE_KEY,
  english.STORAGE_KEY,
  bootdev.STORAGE_KEY,
  brilliant.STORAGE_KEY,
  deepstash.STORAGE_KEY,
  courses.STORAGE_KEY,
  elnaharda.STORAGE_KEY,
  bible.STORAGE_KEY,
  // no ticks: my training log
  kholysthenics.STORAGE_KEY,
  // not a list of its own: the days I ticked something on any of them
  streak.STORAGE_KEY,
] as const
export type ListKey = (typeof LIST_KEYS)[number]

export const isListKey = (key: string): key is ListKey => (LIST_KEYS as readonly string[]).includes(key)

export interface SyncedList {
  /** What's stored, cleaned by the list's own reader: unknown ids and broken parts are gone. */
  normalize(raw: unknown): unknown
  /** Two cleaned copies (and the one they last agreed on, if any) made into one. See merge.ts. */
  merge(base: unknown, here: unknown, there: unknown): unknown
  /** Does this cleaned copy hold anything that "Clear" takes away? */
  hasTicks(stored: unknown): boolean
}

type ConanStored = ReturnType<typeof conan.serializeState>
type OnePaceStored = ReturnType<typeof onePace.serializeState>
type MarvelStored = ReturnType<typeof marvel.serializeState>
type EnglishStored = ReturnType<typeof english.serializeState>
type BrilliantStored = ReturnType<typeof brilliant.serializeState>
type DeepstashStored = ReturnType<typeof deepstash.serializeState>
type CoursesStored = ReturnType<typeof courses.serializeState>
type ElnahardaStored = ReturnType<typeof elnaharda.serializeState>
type BibleStored = ReturnType<typeof bible.serializeState>

/** For the lists that keep their ticks in `watched`: ids in a list, or as Conan does, by name. */
const hasWatched = (s: unknown) => Object.keys((s as { watched: object }).watched).length > 0

/**
 * What Next up follows. The first sign-in on a device takes the account's, unless it has none yet.
 * After that it's a plain setting, so clearing the ticks clears it on both sides.
 */
const mergeLast = (base: string | undefined, here: string, there: string) =>
  base === undefined ? there || here : mergeSetting({ value: base }, here, there)

export const SYNCED: Record<ListKey, SyncedList> = {
  [conan.STORAGE_KEY]: {
    normalize: (raw) => conan.serializeState(conan.parseState(raw)),
    merge: (b, h, t) =>
      mergeFields(b as ConanStored, h as ConanStored, t as ConanStored, [], { watched: mergeTickMap }),
    hasTicks: hasWatched,
  },
  [onePace.STORAGE_KEY]: {
    normalize: (raw) => onePace.serializeState(onePace.parseState(raw)),
    merge: (b, h, t) => mergeFields(b as OnePaceStored, h as OnePaceStored, t as OnePaceStored, ['watched']),
    hasTicks: hasWatched,
  },
  [marvel.STORAGE_KEY]: {
    normalize: (raw) => marvel.serializeState(marvel.parseState(raw)),
    merge: (b, h, t) => mergeFields(b as MarvelStored, h as MarvelStored, t as MarvelStored, ['watched']),
    hasTicks: hasWatched,
  },
  [english.STORAGE_KEY]: {
    normalize: (raw) => english.serializeState(english.parseState(raw)),
    merge: (b, h, t) =>
      mergeFields(b as EnglishStored, h as EnglishStored, t as EnglishStored, ['watched'], { last: mergeLast }),
    hasTicks: hasWatched,
  },
  [bootdev.STORAGE_KEY]: {
    normalize: bootdev.cleanStored,
    merge: (b, h, t) =>
      bootdev.mergeStored(b as bootdev.BootdevStored, h as bootdev.BootdevStored, t as bootdev.BootdevStored),
    hasTicks: hasWatched,
  },
  [brilliant.STORAGE_KEY]: {
    normalize: (raw) => brilliant.serializeState(brilliant.parseState(raw)),
    merge: (b, h, t) =>
      mergeFields(b as BrilliantStored, h as BrilliantStored, t as BrilliantStored, ['watched'], { last: mergeLast }),
    hasTicks: hasWatched,
  },
  [deepstash.STORAGE_KEY]: {
    normalize: (raw) => deepstash.serializeState(deepstash.parseState(raw)),
    merge: (b, h, t) =>
      mergeFields(b as DeepstashStored, h as DeepstashStored, t as DeepstashStored, ['finished', 'reading', 'added'], {
        last: mergeLast,
      }),
    hasTicks: (s) => deepstash.bookCount(deepstash.parseState(s)) > 0,
  },
  [courses.STORAGE_KEY]: {
    normalize: (raw) => courses.serializeState(courses.parseState(raw)),
    merge: (b, h, t) =>
      mergeFields(b as CoursesStored, h as CoursesStored, t as CoursesStored, ['watched', 'tried', 'posted'], {
        lessons: courses.mergeLessons,
      }),
    hasTicks: (s) => courses.tickCount(courses.parseState(s)) > 0,
  },
  [elnaharda.STORAGE_KEY]: {
    normalize: (raw) => elnaharda.serializeState(elnaharda.parseState(raw)),
    merge: (b, h, t) => mergeFields(b as ElnahardaStored, h as ElnahardaStored, t as ElnahardaStored, ['watched']),
    hasTicks: hasWatched,
  },
  [bible.STORAGE_KEY]: {
    normalize: (raw) => bible.serializeState(bible.parseState(raw)),
    merge: (b, h, t) =>
      mergeFields(b as BibleStored, h as BibleStored, t as BibleStored, ['watched'], { last: mergeLast }),
    hasTicks: hasWatched,
  },
  [kholysthenics.STORAGE_KEY]: {
    normalize: parseTraining,
    merge: (b, h, t) => mergeTraining(b as Training | undefined, h as Training, t as Training),
    // no page clears it
    hasTicks: () => false,
  },
  [streak.STORAGE_KEY]: {
    normalize: streak.parseState,
    merge: (b, h, t) =>
      mergeFields(b as streak.StreakState | undefined, h as streak.StreakState, t as streak.StreakState, ['days']),
    // no page clears it
    hasTicks: () => false,
  },
}
