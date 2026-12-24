import { useCallback, useEffect, useRef, useState } from 'react'

/** Reads a JSON value from localStorage. Returns null if it's missing, broken or blocked. */
export function readStored(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

/** Where a change came from: this page, or the account (sync). */
export type StoredFrom = 'page' | 'cloud'

const STORED_EVENT = 'watch-lists:stored'

export interface StoredChange {
  /** What was stored until now */
  before: unknown
  /** The ticks were loaded from a file: saved like any others, but not ticked just now */
  fromFile: boolean
}

/** Saves a value, then tells this tab about it (other tabs hear the browser's own "storage" event). */
export function writeStored(
  key: string,
  value: unknown,
  from: StoredFrom = 'page',
  { fromFile = false }: { fromFile?: boolean } = {},
): void {
  const before = readStored(key)
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full or blocked (private mode): the page still works, it just won't remember
  }
  window.dispatchEvent(new CustomEvent(STORED_EVENT, { detail: { key, from, change: { before, fromFile } } }))
}

/** Calls `fn` for every writeStored in this tab. Returns a function that stops it. */
export function onStored(fn: (key: string, from: StoredFrom, change: StoredChange) => void): () => void {
  const listener = (e: Event) => {
    const { key, from, change } = (e as CustomEvent<{ key: string; from: StoredFrom; change: StoredChange }>).detail
    fn(key, from, change)
  }
  window.addEventListener(STORED_EVENT, listener)
  return () => window.removeEventListener(STORED_EVENT, listener)
}

/**
 * State that lives in localStorage under `key`.
 * `parse` turns whatever is stored (maybe nothing, maybe an old shape) into a good value.
 * It follows changes made in other tabs, and changes that come from the account.
 * Saving what came out of a file? Say so: `setState(next, { fromFile: true })`.
 */
export function useStoredState<T>(key: string, parse: (raw: unknown) => T, serialize: (value: T) => unknown) {
  const [value, setValue] = useState<T>(() => parse(readStored(key)))
  /** The newest value, also before the page is drawn again: a tick right after one from the account keeps both. */
  const current = useRef(value)

  useEffect(() => {
    const read = () => setValue((current.current = parse(readStored(key))))
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) read()
    }
    window.addEventListener('storage', onStorage)
    const stop = onStored((k, from) => {
      if (k === key && from === 'cloud') read()
    })
    return () => {
      window.removeEventListener('storage', onStorage)
      stop()
    }
  }, [key, parse])

  const update = useCallback(
    (next: T | ((prev: T) => T), options?: { fromFile?: boolean }) => {
      const v = typeof next === 'function' ? (next as (prev: T) => T)(current.current) : next
      current.current = v
      writeStored(key, serialize(v), 'page', options)
      setValue(v)
    },
    [key, serialize],
  )

  return [value, update] as const
}
