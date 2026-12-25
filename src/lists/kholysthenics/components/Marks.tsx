import { useDay } from '../../../shared/clock'
import { plural } from '../../../shared/format'
import { months, since, type Log } from '../model'
import { Tally } from './Tally'

/** A mark for every session, month by month. `fresh`: the last one was just made, so it's drawn in front of me. */
export function Marks({ log, fresh }: { log: Log; fresh?: boolean }) {
  const all = months(log)
  const before = (i: number) => all.slice(0, i).reduce((n, m) => n + m.done, 0)
  return (
    <section className="marks" aria-labelledby="marks">
      <h2 id="marks">
        {plural(before(all.length), 'session')} since {since(log, useDay())}
      </h2>
      <ul>
        {all.map(({ month, name, done }, i) => (
          <li key={month}>
            <Tally n={done} from={before(i)} fresh={fresh && i === all.length - 1} />
            <span>
              {name} <b>{done}</b>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
