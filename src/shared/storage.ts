import { useCallback, useEffect, useRef, useState } from 'react'

/** Reads a JSON value from localStorage. Returns null if it's missing, broken or blocked. */
export function readStored(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

export function writeStored(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full or blocked (private mode): the page still works, it just won't remember
  }
}

/**
 * State that lives in localStorage under `key`.
 * `parse` turns whatever is stored (maybe nothing, maybe an old shape) into a good value.
 * It follows changes made in other tabs, too.
 */
export function useStoredState<T>(key: string, parse: (raw: unknown) => T, serialize: (value: T) => unknown) {
  const [value, setValue] = useState<T>(() => parse(readStored(key)))
  const current = useRef(value)

  useEffect(() => {
    current.current = value
  }, [value])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) setValue(parse(readStored(key)))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key, parse])

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      const v = typeof next === 'function' ? (next as (prev: T) => T)(current.current) : next
      current.current = v
      writeStored(key, serialize(v))
      setValue(v)
    },
    [key, serialize],
  )

  return [value, update] as const
}
