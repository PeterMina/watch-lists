// Your ticks in the English Log, as kept in this browser and as saved to a file.

import { readStored } from '../../shared/storage'
import { makeTicksFile } from '../../shared/ticksFile'
import type { ListSummary } from '../one-pace/state'
import raw from './data/english-lessons-2026-12-23.json'
import { buildList, getProgress, type EnglishList, type EnglishState, type RawList } from './model'
import { summaryNext } from './text'

export const englishList: EnglishList = buildList(raw as RawList)

/** Not the old "english-log-v1": that one held a list you typed yourself, in another shape. */
export const STORAGE_KEY = 'english-lessons-v1'

export const emptyState: EnglishState = { watched: new Set(), last: '' }

const known = (list: EnglishList, id: unknown): id is string => typeof id === 'string' && Object.hasOwn(list.byId, id)

/** Turns whatever is stored into a good state: unknown ids are dropped. */
export function parseState(stored: unknown, list: EnglishList = englishList): EnglishState {
  if (!stored || typeof stored !== 'object') return emptyState
  const { watched, last } = stored as Record<string, unknown>
  return {
    watched: new Set(Array.isArray(watched) ? watched.filter((id) => known(list, id)) : []),
    last: known(list, last) ? last : '',
  }
}

export const serializeState = (s: EnglishState) => ({ watched: [...s.watched], last: s.last })

/** The file "Save my ticks to a file" makes. */
export const ticksFileOf = (s: EnglishState, today?: string) =>
  makeTicksFile('English Log', 'english-log-ticks', s.watched, { last: s.last }, today)

/** The last lesson in a ticks file, if this list knows it. */
export const readFileSettings = (data: Record<string, unknown>, list: EnglishList = englishList) => ({
  last: known(list, data.last) ? data.last : '',
})

/** For the home page card: what's next and how many lessons are done. */
export function englishSummary(state: EnglishState, list: EnglishList = englishList): ListSummary {
  const p = getProgress(list, state)
  return { next: summaryNext(p), done: p.done, total: p.total }
}

export const readEnglishState = () => parseState(readStored(STORAGE_KEY))
