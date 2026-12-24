import { useEffect, useState } from 'react'
import { copticOf, sameDay, type CopticDay } from './calendar'

const now = () => copticOf(new Date())

/** Looks at the clock now and then, and when you come back to the page. */
function onClock(look: () => void) {
  const timer = setInterval(look, 20_000)
  document.addEventListener('visibilitychange', look)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', look)
  }
}

/** Today's Coptic day. A page left open moves to the next one at midnight, or when you come back to it. */
export function useToday() {
  const [today, setToday] = useState(now)
  useEffect(() => onClock(() => setToday((was) => (sameDay(was, now()) ? was : now()))), [])
  return today
}

/** Time to watch an episode and come back to tick it. */
const STAY = 3 * 3_600_000

/** The day in the door. It's today, unless you went to another day or opened an episode: then it stays on that day
    for a while, also past midnight, so the tick lands on the day you watched. */
export function useDoor(today: CopticDay) {
  const [held, setHeld] = useState<{ day: CopticDay; since: number } | null>(null)
  useEffect(() => onClock(() => setHeld((h) => (h && Date.now() - h.since > STAY ? null : h))), [])
  return {
    day: held?.day ?? today,
    stayOn: (day: CopticDay) => setHeld({ day, since: Date.now() }),
    followToday: () => setHeld(null),
  }
}
