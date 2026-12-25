import type { CSSProperties, ReactNode } from 'react'
import { plural } from '../../../shared/format'
import { dayText, kgOf, resultOf, type Block } from '../model'
import { SidePlates } from './Plates'

/** Every session of the block I'm in: what I did, what I skipped and what's left. */
export function BlockList({ block, children }: { block: Block; children?: ReactNode }) {
  const { sessions, from, to, done, skipped, left, next } = block
  const are = (n: number, one = 'is', many = 'are') => `${n} ${n === 1 ? one : many}`
  const said = skipped
    ? `${are(done)} done, ${are(skipped, 'was', 'were')} skipped and ${are(left)} left.`
    : `${are(done)} done and ${are(left)} left.`
  /** Two columns on a wide screen: this many in the first one */
  const rows = Math.ceil(sessions.length / 2)
  return (
    <section className="wrap" aria-labelledby="block">
      <h2 id="block">{from === to ? `Day ${from}` : `Days ${from} to ${to}`}</h2>
      <p className="lead">
        This block has {plural(sessions.length, 'session')}. {said}
      </p>
      <ol className="block" style={{ '--rows': rows } as CSSProperties}>
        {sessions.map((s, i) => {
          const kg = s.status === 'skipped' ? null : kgOf(s)
          const end = i % rows === rows - 1 || i === sessions.length - 1
          return (
            <li
              key={s.id}
              className={`${s === next ? 'now' : s.status}${i % rows ? '' : ' first'}${end ? ' end' : ''}`}
              {...(s === next && { 'aria-current': true })}
            >
              <span className="n">{s.day}</span>
              <span>
                <span className="t">{s.type}</span>
                <span className="r">
                  {kg !== null && <SidePlates kg={kg} />}
                  {resultOf(s)}
                </span>
              </span>
              <span className="d">{s.date ? dayText(s.date) : s === next && 'Next'}</span>
              {s.remark && (
                <details className="remark">
                  <summary>My note</summary>
                  <p>{s.remark}</p>
                </details>
              )}
            </li>
          )
        })}
      </ol>
      {children}
    </section>
  )
}
