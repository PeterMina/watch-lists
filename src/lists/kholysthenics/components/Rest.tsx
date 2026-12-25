import { useEffect, useState } from 'react'

const HOUR = 3_600_000

/** Always in sight at the bottom: how long I've been resting, and what's next. */
export function Rest({ from, next, day }: { from: number | null; next: string | null; day: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const ms = from === null ? HOUR : Math.max(0, now - from)
  // after an hour I'm not resting any more
  if (ms >= HOUR) return <div className="rest" aria-hidden="true" />
  const s = Math.floor(ms / 1000)
  return (
    <div className="rest on">
      <div className="wrap">
        <strong role="timer">
          {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
        </strong>
        {next ? (
          <span>
            Rest. Next up:<b>{next}</b>
          </span>
        ) : (
          <span>
            <b>That's everything.</b>Log day {day} when you're ready.
          </span>
        )}
      </div>
    </div>
  )
}
