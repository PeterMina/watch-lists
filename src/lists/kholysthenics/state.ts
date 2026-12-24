// My workouts in this browser and in my account. The app is where I log them: this is only a copy to look at.

import { useEffect, useState } from 'react'
import { onStored, readStored } from '../../shared/storage'
import { mergeSetting } from '../../sync/merge'
import { currentBlock, kgOf, months, parseLog, resultOf, since, type Log } from './model'

export const STORAGE_KEY = 'kholysthenics-v1'

export const readLog = () => parseLog(readStored(STORAGE_KEY))

/** The log in this browser. It follows the app, my other tabs and my account. */
export function useLog(): Log {
  const [log, setLog] = useState(readLog)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) setLog(readLog())
    }
    window.addEventListener('storage', onStorage)
    const stop = onStored((key) => {
      if (key === STORAGE_KEY) setLog(readLog())
    })
    return () => {
      window.removeEventListener('storage', onStorage)
      stop()
    }
  }, [])
  return log
}

/**
 * Two copies made into one. They're copies of the same thing, so the newer one wins whole: an old copy must
 * never bring back what the app has changed since. When the app was offline the time stays the same, and then
 * the side that changed it wins.
 */
export function mergeLogs(base: Log | undefined, here: Log, there: Log): Log {
  if (here.at !== there.at) return Date.parse(here.at || '1970') > Date.parse(there.at || '1970') ? here : there
  return mergeSetting(base && { value: base }, here, there)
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
