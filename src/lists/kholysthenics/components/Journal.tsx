import { useState } from 'react'
import { plural } from '../../../shared/format'
import { byMonth, dayText, journal, resultOf, type Log, type Session } from '../model'
import type { SessionType } from '../training'

const TYPES: SessionType[] = ['Pull', 'Push', 'Legs', 'Supersets']

/** What I wrote that day, or what I logged. */
const textOf = (s: Session) =>
  s.note || [resultOf(s), ...s.work.map((w) => `${w.slot}: ${w.text}`), s.remark].filter(Boolean).join('\n')

/** Every day before this block. A month opens, then a day in it. */
export function Journal({ log }: { log: Log }) {
  const [type, setType] = useState<SessionType | null>(null)
  const all = journal(log)
  if (!all.length) return null
  const of = (t: SessionType | null) => (t ? all.filter((s) => s.type === t) : all)
  const days = all.map((s) => s.day)
  return (
    <section className="wrap" aria-labelledby="journal">
      <h2 id="journal">The journal</h2>
      <p className="lead">
        Days {Math.min(...days)} to {Math.max(...days)}, the way I wrote them. Open a month, then a day.
      </p>
      <div className="pick">
        {[null, ...TYPES].map((t) => (
          <button key={t} type="button" aria-pressed={t === type} onClick={() => setType(t)}>
            {t ?? 'All'} {of(t).length}
          </button>
        ))}
      </div>
      <div>
        {byMonth(of(type)).map(({ month, name, sessions }, i) => (
          <details className="month" key={`${type} ${month}`} open={i === 0}>
            <summary>
              <b>{name}</b>
              <span>{plural(sessions.length, 'session')}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 9l7 7 7-7" />
              </svg>
            </summary>
            <ul>
              {sessions.map((s) => (
                <li key={s.id}>
                  <details>
                    <summary>
                      <b>Day {s.day}</b>
                      {s.type}
                      <span>{dayText(s.date)}</span>
                    </summary>
                    <pre>{textOf(s)}</pre>
                  </details>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </section>
  )
}
