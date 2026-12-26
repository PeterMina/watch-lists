import { trainedOn } from '../lists/kholysthenics/model'
import { useLog } from '../lists/kholysthenics/state'
import { useDay } from '../shared/clock'
import { useStoredState } from '../shared/storage'
import { useSync } from '../sync/context'
import { streakOf } from './model'
import { parseState, STORAGE_KEY, type StreakState } from './state'

const asIs = (s: StreakState) => s

/** The days I did something: every tick has a mark, and a workout has a date of its own. */
export function useMarks() {
  const [{ days: marks }] = useStoredState(STORAGE_KEY, parseState, asIs)
  const today = useDay()
  const { isMe } = useSync()
  const log = useLog()
  /** The day of my first tick ever, or today */
  const first = marks[0]?.slice(0, 10) ?? today
  /** Every day I trained. It's read from the workouts, never saved here. */
  const trained = isMe ? trainedOn(log, '') : []
  // it counts like a tick, from the day the streak began
  const counted = trained.filter((day) => day >= first).map((day) => `${day} khol`)
  return { marks, trained, first, today, streak: streakOf([...marks, ...counted], today) }
}
