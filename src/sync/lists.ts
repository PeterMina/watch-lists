// The four lists that sync with the account, and what sync needs to know about each one.

import * as conan from '../lists/conan/state'
import * as english from '../lists/english/state'
import * as marvel from '../lists/marvel/state'
import * as onePace from '../lists/one-pace/state'
import { mergeFields, mergeSetting, mergeTickMap } from './merge'

export const LIST_KEYS = [conan.STORAGE_KEY, onePace.STORAGE_KEY, marvel.STORAGE_KEY, english.STORAGE_KEY] as const
export type ListKey = (typeof LIST_KEYS)[number]

export const isListKey = (key: string): key is ListKey => (LIST_KEYS as readonly string[]).includes(key)

export interface SyncedList {
  /** What's stored, cleaned by the list's own reader: unknown ids and broken parts are gone. */
  normalize(raw: unknown): unknown
  /** Two cleaned copies (and the one they last agreed on, if any) made into one. See merge.ts. */
  merge(base: unknown, here: unknown, there: unknown): unknown
}

type ConanStored = ReturnType<typeof conan.serializeState>
type OnePaceStored = ReturnType<typeof onePace.serializeState>
type MarvelStored = ReturnType<typeof marvel.serializeState>
type EnglishStored = ReturnType<typeof english.serializeState>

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
  },
  [onePace.STORAGE_KEY]: {
    normalize: (raw) => onePace.serializeState(onePace.parseState(raw)),
    merge: (b, h, t) => mergeFields(b as OnePaceStored, h as OnePaceStored, t as OnePaceStored, ['watched']),
  },
  [marvel.STORAGE_KEY]: {
    normalize: (raw) => marvel.serializeState(marvel.parseState(raw)),
    merge: (b, h, t) => mergeFields(b as MarvelStored, h as MarvelStored, t as MarvelStored, ['watched']),
  },
  [english.STORAGE_KEY]: {
    normalize: (raw) => english.serializeState(english.parseState(raw)),
    merge: (b, h, t) =>
      mergeFields(b as EnglishStored, h as EnglishStored, t as EnglishStored, ['watched'], { last: mergeLast }),
  },
}
