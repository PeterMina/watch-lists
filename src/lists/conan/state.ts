// Your ticks, "No movies" and tags for Conan Pace, as kept in this browser.

import { readStored } from '../../shared/storage'
import { makeTicksFile } from '../../shared/ticksFile'
import type { ListSummary } from '../one-pace/state'
import { conanList, isTagId, TAG_ORDER, type ConanList, type TagId } from './model'
import { getProgress, summaryNext, type ConanSettings, type ConanState, type MoviesMode } from './progress'

/** Same key and shape as the old single-file page: { watched: { "12": true, "m1": true }, filter, movies, tags } */
export const STORAGE_KEY = 'conan-pace-v1'

export const emptyState: ConanState = { watched: new Set(), movies: 'story', tags: TAG_ORDER }

/** "No movies" is "none"; anything else (the old "all" and "extras" too) shows them */
const readMovies = (v: unknown): MoviesMode => (v === 'none' ? 'none' : 'story')

/** Tags in button order. Missing tags mean every tag is on, like a first visit. */
const readTags = (v: unknown): TagId[] => (Array.isArray(v) ? TAG_ORDER.filter((t) => v.includes(t)) : TAG_ORDER)

/** Turns whatever is stored into a good state: unknown keys are dropped. */
export function parseState(raw: unknown, list: ConanList = conanList): ConanState {
  if (!raw || typeof raw !== 'object') return emptyState
  const r = raw as Record<string, unknown>
  const w = r.watched && typeof r.watched === 'object' ? (r.watched as Record<string, unknown>) : {}
  return {
    watched: new Set(Object.keys(w).filter((k) => w[k] && list.keys.has(k))),
    movies: readMovies(r.movies),
    tags: readTags(r.tags),
  }
}

export const serializeState = (s: ConanState) => ({
  watched: Object.fromEntries([...s.watched].map((k) => [k, true])),
  filter: 'main',
  movies: s.movies,
  tags: [...s.tags],
})

/** The file "Save my ticks to a file" makes. */
export const ticksFileOf = (s: ConanState, today?: string) =>
  makeTicksFile('Conan Pace', 'conan-pace-ticks', s.watched, { movies: s.movies, tags: [...s.tags] }, today)

/** Reads "No movies" and the tags out of a ticks file. Only known tags count. */
export function readFileSettings(data: Record<string, unknown>): Partial<ConanSettings> {
  const out: Partial<ConanSettings> = {}
  if (data.movies === 'none' || data.movies === 'story') out.movies = data.movies
  if (Array.isArray(data.tags))
    out.tags = TAG_ORDER.filter((t) => (data.tags as unknown[]).some((x) => isTagId(x) && x === t))
  return out
}

/** For the home page card: what's next and how many episodes are done, of those that show. */
export function conanSummary(state: ConanState, list: ConanList = conanList): ListSummary {
  const p = getProgress(list, state)
  return { next: summaryNext(p.next), done: p.doneEps, total: p.totalEps }
}

export const readConanState = () => parseState(readStored(STORAGE_KEY))
