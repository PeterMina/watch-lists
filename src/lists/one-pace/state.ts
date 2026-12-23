// Your ticks and switches for One Pace Log, as kept in this browser.

import { readStored } from '../../shared/storage'
import { makeTicksFile } from '../../shared/ticksFile'
import { onePaceList, type OnePaceList } from './model'
import { getProgress, summaryNext, type Switches } from './progress'

/** Same key as the old single-file page, so nothing changes for a browser that used it. */
export const STORAGE_KEY = 'onepace-log-v1'
export const SWITCH_NAMES = ['showTitles', 'showFiller', 'showFilms'] as const

export interface OnePaceState extends Switches {
  watched: ReadonlySet<string>
}

export const emptyState: OnePaceState = { watched: new Set(), showTitles: false, showFiller: false, showFilms: false }

/** Turns whatever is stored into a good state: unknown ids are dropped, missing switches are off. */
export function parseState(raw: unknown, list: OnePaceList = onePaceList): OnePaceState {
  if (!raw || typeof raw !== 'object') return emptyState
  const r = raw as Record<string, unknown>
  const ids = Array.isArray(r.watched) ? r.watched : []
  return {
    watched: new Set(ids.filter((id): id is string => typeof id === 'string' && Object.hasOwn(list.byId, id))),
    showTitles: r.showTitles === true,
    showFiller: r.showFiller === true,
    showFilms: r.showFilms === true,
  }
}

export const serializeState = (s: OnePaceState) => ({
  watched: [...s.watched],
  showTitles: s.showTitles,
  showFiller: s.showFiller,
  showFilms: s.showFilms,
})

/** The file "Save my ticks to a file" makes. */
export const ticksFileOf = (s: OnePaceState, today?: string) =>
  makeTicksFile(
    'One Pace Log',
    'one-pace-log-ticks',
    s.watched,
    { showTitles: s.showTitles, showFiller: s.showFiller, showFilms: s.showFilms },
    today,
  )

export interface ListSummary {
  next: string | null
  done: number
  total: number
}

/** For the home page card: what's next and how many are done. */
export function onePaceSummary(state: OnePaceState, list: OnePaceList = onePaceList): ListSummary {
  const p = getProgress(list, state.watched)
  return { next: summaryNext(p.next), done: p.watchedCount, total: list.items.length }
}

export const readOnePaceState = () => parseState(readStored(STORAGE_KEY))
