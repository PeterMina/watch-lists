// Save your ticks to a file, and load them back: in this browser or another one.
// The file holds only the ticked ids and the page's settings (its switches, or its tags).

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
  settings: Record<string, unknown>,
  today = isoDay(),
): { name: string; text: string; count: number } {
  const ids = [...watched]
  const data: TicksFile = { page, saved: today, watched: ids, ...settings }
  return { name: `${fileStem}-${today}.json`, text: JSON.stringify(data, null, 1), count: ids.length }
}

/** `word` is what a list counts: ticks, or books. */
export const savedMessage = (count: number, name: string, word = 'tick') =>
  `Saved ${plural(count, word)} to "${name}". Look in your Downloads folder.`

export type LoadResult<S = Record<string, boolean>> =
  { ok: false; message: string } | { ok: true; ids: string[]; switches: S; message: string }

/** Reads the settings out of a file: true/false switches by name, or the page's own reader. */
type SettingsReader<S> = readonly string[] | ((data: Record<string, unknown>) => S)

/**
 * Reads a ticks file. Keeps only the ids this list knows, and only the settings the page reads.
 * Ids may be numbers (Conan episodes): they count as text. Doesn't change anything itself: the page
 * asks before it replaces your ticks.
 * `page`, the list's own name, is for a list whose ids look like another list's: it refuses that one's files.
 */
export function readTicksFile<S = Record<string, boolean>>(
  fileName: string,
  text: string,
  isKnownId: (id: string) => boolean,
  settings: SettingsReader<S>,
  word = 'tick',
  page?: string,
): LoadResult<S> {
  let data: unknown = null
  try {
    data = JSON.parse(text)
  } catch {
    // not JSON: handled below
  }
  const { watched, page: from = page } = (data ?? {}) as Partial<TicksFile>
  if (!data || typeof data !== 'object' || !Array.isArray(watched) || (page && from !== page)) {
    return { ok: false, message: `"${fileName}" isn't a ${word}s file from this page. Nothing changed.` }
  }
  const asText = watched.map((id: unknown) => (typeof id === 'number' ? String(id) : id))
  const ids = [...new Set(asText.filter((id): id is string => typeof id === 'string' && isKnownId(id)))]
  if (watched.length && !ids.length) {
    return { ok: false, message: `None of the ${word}s in "${fileName}" match this list. Nothing changed.` }
  }
  const switches = readSettings(data as Record<string, unknown>, settings)
  const when = longDay((data as Partial<TicksFile>).saved)
  const left = watched.length - ids.length
  const message =
    `Loaded ${plural(ids.length, word)} from "${fileName}"${when ? `, saved on ${when}` : ''}.` +
    (left ? ` ${left} of them didn't match this list and ${left === 1 ? 'was' : 'were'} left out.` : '')
  return { ok: true, ids, switches, message }
}

function readSettings<S>(data: Record<string, unknown>, settings: SettingsReader<S>): S {
  if (typeof settings === 'function') return settings(data)
  const switches: Record<string, boolean> = {}
  for (const k of settings) {
    if (typeof data[k] === 'boolean') switches[k] = data[k]
  }
  return switches as S
}

export const replaceQuestion = (have: number, incoming: number, word = 'tick') =>
  `Replace your ${plural(have, word)} with the ${incoming} in this file?`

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
