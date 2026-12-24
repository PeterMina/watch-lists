import { useEffect, useState } from 'react'
import { isoDay } from './format'

/** Looks at the clock now and then, and when you come back to the page. */
export function onClock(look: () => void) {
  const timer = setInterval(look, 20_000)
  document.addEventListener('visibilitychange', look)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', look)
  }
}

/** Today as YYYY-MM-DD. A page left open moves to the next day at midnight, or when you come back to it. */
export function useDay() {
  const [day, setDay] = useState(isoDay)
  useEffect(() => onClock(() => setDay(isoDay())), [])
  return day
}
