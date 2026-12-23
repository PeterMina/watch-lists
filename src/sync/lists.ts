// The four lists that sync with the account, and what sync needs to know about each one.

import { plural } from '../shared/format'
import * as conan from '../lists/conan/state'
import * as english from '../lists/english/state'
import * as marvel from '../lists/marvel/state'
import * as onePace from '../lists/one-pace/state'

export const LIST_KEYS = [conan.STORAGE_KEY, onePace.STORAGE_KEY, marvel.STORAGE_KEY, english.STORAGE_KEY] as const
export type ListKey = (typeof LIST_KEYS)[number]

export const isListKey = (key: string): key is ListKey => (LIST_KEYS as readonly string[]).includes(key)

export interface SyncedList {
  name: string
  /** What's stored, cleaned by the list's own reader: unknown ids and broken parts are gone. */
  normalize(raw: unknown): unknown
  /** Ticks (or, in the English Log, things added). 0 means the list is empty. */
  count(raw: unknown): number
  countText(n: number): string
  /** The same file "Save my ticks to a file" makes, so it can be loaded back. */
  backupFile(raw: unknown): { name: string; text: string }
}

const ticks = (n: number) => plural(n, 'tick')

export const SYNCED: Record<ListKey, SyncedList> = {
  [conan.STORAGE_KEY]: {
    name: 'Conan Pace',
    normalize: (raw) => conan.serializeState(conan.parseState(raw)),
    count: (raw) => conan.parseState(raw).watched.size,
    countText: ticks,
    backupFile: (raw) => conan.ticksFileOf(conan.parseState(raw)),
  },
  [onePace.STORAGE_KEY]: {
    name: 'One Pace Log',
    normalize: (raw) => onePace.serializeState(onePace.parseState(raw)),
    count: (raw) => onePace.parseState(raw).watched.size,
    countText: ticks,
    backupFile: (raw) => onePace.ticksFileOf(onePace.parseState(raw)),
  },
  [marvel.STORAGE_KEY]: {
    name: 'Marvel Pace',
    normalize: (raw) => marvel.serializeState(marvel.parseState(raw)),
    count: (raw) => marvel.parseState(raw).watched.size,
    countText: ticks,
    backupFile: (raw) => marvel.ticksFileOf(marvel.parseState(raw)),
  },
  [english.STORAGE_KEY]: {
    name: 'English Log',
    normalize: (raw) => english.serializeState(english.parseState(raw)),
    count: (raw) => english.parseState(raw).entries.length,
    countText: (n) => plural(n, 'thing'),
    backupFile: (raw) => english.makeLogFile(english.parseState(raw)),
  },
}
