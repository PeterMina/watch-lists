// Two weeks of made-up training, as the log keeps it. The real one is private.

import type { TrainingLift, TrainingSession } from '../training'
import { sampleSessions } from './sample'

const pull = (load: number): TrainingLift => ({
  key: 'pullup',
  name: 'Weighted pull ups',
  load,
  sets: 3,
  repMin: 4,
  repMax: 6,
  best: 32.5,
  increment: 2.5,
  incrementFast: 5,
})
const day = (n: number, type: string, lifts: TrainingLift[]) => ({
  ...sampleSessions()[10],
  _id: `block-${n}`,
  day: n,
  order: n,
  type,
  lifts,
})

export const TODAY = '2026-12-24'

/** Days 7 to 14: 7 and 9 are done, 8 is skipped, 10 is next. Pull ups come back on day 13. */
export const training = () => {
  const sessions = sampleSessions().map((s) => ({ ...s, block: s.block === 'archive' ? s.block : '7-14' }))
  sessions[9].lifts = [pull(17.5)]
  return [...sessions, day(13, 'Pull', [pull(17.5)]), day(14, 'Push', [])] as TrainingSession[]
}

export const session = (sessions: TrainingSession[], n: number) => sessions.find((s) => s.day === n)!
export const sets = (kg: number, ...reps: number[]) => reps.map((r) => ({ reps: r, kg }))
export const entry = (lifts: Record<string, { reps: number; kg: number }[]> = {}, more: object = {}) => ({
  lifts,
  done: {},
  notes: '',
  date: TODAY,
  ...more,
})
