// My training log in this browser, on its way to my account and my other devices.

import { useEffect, useMemo, useState } from 'react'
import { onStored, readStored, writeStored } from '../../shared/storage'
import { currentBlock, kgOf, logOf, months, resultOf, since, type Log } from './model'
import { parseTraining, type Training, type TrainingSession } from './training'

/**
 * The whole log. `kholysthenics-v1` was a small copy of it, from when I logged in the app. That one is never
 * read again: a tab still open on it can't mix up the two.
 */
export const STORAGE_KEY = 'kholysthenics-log-v1'

export const readTraining = () => parseTraining(readStored(STORAGE_KEY))

/** Saves the log. False when this browser couldn't: no room, or it isn't allowed. */
export function saveTraining(sessions: readonly TrainingSession[]): boolean {
  writeStored(STORAGE_KEY, { sessions })
  return JSON.stringify(readStored(STORAGE_KEY)) === JSON.stringify({ sessions })
}

/** The log in this browser. It follows my other tabs and my account. */
export function useTraining(): Training {
  const [training, setTraining] = useState(readTraining)
  useEffect(() => {
    const read = () => setTraining(readTraining())
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) read()
    }
    window.addEventListener('storage', onStorage)
    const stop = onStored((key) => {
      if (key === STORAGE_KEY) read()
    })
    return () => {
      window.removeEventListener('storage', onStorage)
      stop()
    }
  }, [])
  return training
}

/** The same log, as the pages show it */
export function useLog(): Log {
  const training = useTraining()
  return useMemo(() => logOf(training), [training])
}

export interface KholysthenicsSummary {
  /** "Day 10, Pull: weighted pull ups at +10 kg", or null when the block is done */
  next: string | null
  /** The weight it hangs on the chain */
  kg: number | null
  /** One for every session of the block */
  block: ('done' | 'skipped' | 'next' | 'planned')[]
  done: number
  total: number
  /** Every session I ever did */
  all: number
  since: string
}

/** "Weighted dips" -> "weighted dips", but "L-sit" stays */
const inside = (s: string) => s.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())

/** What the home page says, or null when there's nothing here. */
export function summaryOf(log: Log, today: string): KholysthenicsSummary | null {
  if (!log.sessions.length) return null
  const block = currentBlock(log)
  const next = block?.next ?? null
  return {
    next: next && `Day ${next.day}, ${next.type}: ${inside(resultOf(next))}`,
    kg: next && kgOf(next),
    block: (block?.sessions ?? []).map((s) => (s === next ? 'next' : s.status)),
    done: block?.done ?? 0,
    total: block?.sessions.length ?? 0,
    all: months(log).reduce((n, m) => n + m.done, 0),
    since: since(log, today),
  }
}
