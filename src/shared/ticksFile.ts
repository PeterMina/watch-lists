// Save your ticks to a file, and load them back: in this browser or another one.
// The file holds only the ticked ids and the page's switches.

import { isoDay, longDay, plural } from './format'

export interface TicksFile {
  page: string
  saved: string
  watched: string[]
  [switchName: string]: unknown
}

export function makeTicksFile(
  page: string,
  fileStem: string,
  watched: Iterable<string>,
  switches: Record<string, boolean>,
  today = isoDay(),
): { name: string; text: string; count: number } {
  const ids = [...watched]
  const data: TicksFile = { page, saved: today, watched: ids, ...switches }
  return { name: `${fileStem}-${today}.json`, text: JSON.stringify(data, null, 1), count: ids.length }
}

export const savedMessage = (count: number, name: string) =>
  `Saved ${plural(count, 'tick')} to "${name}". Look in your Downloads folder.`

export type LoadResult =
  { ok: false; message: string } | { ok: true; ids: string[]; switches: Record<string, boolean>; message: string }

/**
 * Reads a ticks file. Keeps only the ids this list knows, and only the switches it names.
 * Doesn't change anything itself: the page asks before it replaces your ticks.
 */
export function readTicksFile(
  fileName: string,
  text: string,
  isKnownId: (id: string) => boolean,
  switchNames: readonly string[],
): LoadResult {
  let data: unknown = null
  try {
    data = JSON.parse(text)
  } catch {
    // not JSON: handled below
  }
  const watched = (data as Partial<TicksFile> | null)?.watched
  if (!data || typeof data !== 'object' || !Array.isArray(watched)) {
    return { ok: false, message: `"${fileName}" isn't a ticks file from this page. Nothing changed.` }
  }
  const ids = [...new Set(watched.filter((id): id is string => typeof id === 'string' && isKnownId(id)))]
  if (watched.length && !ids.length) {
    return { ok: false, message: `None of the ticks in "${fileName}" match this list. Nothing changed.` }
  }
  const switches: Record<string, boolean> = {}
  for (const k of switchNames) {
    const v = (data as Record<string, unknown>)[k]
    if (typeof v === 'boolean') switches[k] = v
  }
  const when = longDay((data as Partial<TicksFile>).saved)
  const left = watched.length - ids.length
  const message =
    `Loaded ${plural(ids.length, 'tick')} from "${fileName}"${when ? `, saved on ${when}` : ''}.` +
    (left ? ` ${left} of them didn't match this list and ${left === 1 ? 'was' : 'were'} left out.` : '')
  return { ok: true, ids, switches, message }
}

export const replaceQuestion = (have: number, incoming: number) =>
  `Replace your ${plural(have, 'tick')} with the ${incoming} in this file?`

/** Starts a download of a text file in the browser. */
export function downloadText(name: string, text: string): void {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
