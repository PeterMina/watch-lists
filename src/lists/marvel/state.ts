// Your ticks, the order and the switches for Marvel Pace, as kept in this browser.

import { readStored } from '../../shared/storage'
import { isoDay } from '../../shared/format'
import { makeTicksFile } from '../../shared/ticksFile'
import type { ListSummary } from '../one-pace/state'
import {
  buildList,
  DEFAULT_SWITCHES,
  isSwitchId,
  SWITCH_ORDER,
  type MarvelList,
  type Order,
  type RawList,
  type SwitchId,
} from './model'
import { getProgress, summaryNext, type MarvelState } from './progress'
import raw from './data/marvel-list-2026-12-23.json'

/** The list as of today: titles whose date has passed can be ticked. */
export const marvelList: MarvelList = buildList(raw as RawList, isoDay())

export const STORAGE_KEY = 'marvel-pace-v1'

export const emptyState: MarvelState = { watched: new Set(), order: 'release', switches: DEFAULT_SWITCHES }

const readOrder = (v: unknown): Order => (v === 'story' ? 'story' : 'release')
/** Switches in button order. Missing switches mean a first visit: the main story. */
const readSwitches = (v: unknown): SwitchId[] =>
  Array.isArray(v) ? SWITCH_ORDER.filter((id) => v.includes(id)) : [...DEFAULT_SWITCHES]

/** Turns whatever is stored into a good state: unknown ids are dropped. */
export function parseState(raw: unknown, list: MarvelList = marvelList): MarvelState {
  if (!raw || typeof raw !== 'object') return emptyState
  const r = raw as Record<string, unknown>
  const ids = Array.isArray(r.watched) ? r.watched : []
  return {
    watched: new Set(ids.filter((id): id is string => typeof id === 'string' && Object.hasOwn(list.byId, id))),
    order: readOrder(r.order),
    switches: readSwitches(r.switches),
  }
}

export const serializeState = (s: MarvelState) => ({
  watched: [...s.watched],
  order: s.order,
  switches: [...s.switches],
})

/** The file "Save my ticks to a file" makes. */
export const ticksFileOf = (s: MarvelState, today?: string) =>
  makeTicksFile('Marvel Pace', 'marvel-pace-ticks', s.watched, { order: s.order, switches: [...s.switches] }, today)

/** Reads the order and the switches out of a ticks file. Only known switches count. */
export function readFileSettings(data: Record<string, unknown>): Partial<Pick<MarvelState, 'order' | 'switches'>> {
  const out: Partial<Pick<MarvelState, 'order' | 'switches'>> = {}
  if (data.order === 'release' || data.order === 'story') out.order = data.order
  if (Array.isArray(data.switches))
    out.switches = SWITCH_ORDER.filter((id) => (data.switches as unknown[]).some((x) => isSwitchId(x) && x === id))
  return out
}

/** For the home page card: what's next and how many of the titles that show are done. */
export function marvelSummary(state: MarvelState, list: MarvelList = marvelList): ListSummary {
  const p = getProgress(list, state)
  return { next: summaryNext(p.next), done: p.done, total: p.total }
}

export const readMarvelState = () => parseState(readStored(STORAGE_KEY))
