import { Link } from 'react-router'
import { dayText, type Block, type Session } from '../model'
import { LOG_PATH } from '../urls'

const setsOf = ({ lifts }: Session) =>
  lifts.map(({ name, sets, lo, hi, kg }) => {
    const reps = lo === hi ? `${lo}` : `${lo} to ${hi}`
    return `${name}, ${sets} sets of ${reps}${kg === undefined ? '' : ` at +${kg} kg`}`
  })

/** The day's work under its headings, in the order the app has them */
function headings(s: Session) {
  const out = new Map<string, string[]>()
  for (const { slot, text } of s.work) {
    const name = slot === 'Access.' ? 'Accessories' : slot
    out.set(name, [...(out.get(name) ?? []), text])
  }
  return [...out]
}

interface Props {
  block: Block
  /** The last day I trained */
  last: string | undefined
  /** I've tapped something for the next session already */
  begun: boolean
}

/** What to do in the next session, and the way to log it. When the block is done, where to get more. */
export function Next({ block: { next, from, to }, last, begun }: Props) {
  const lastText = last ? `Last one: ${dayText(last)}.` : ''
  if (!next)
    return (
      <section className="next" aria-label="Next session">
        <h2>Block done</h2>
        <p className="when">
          Every session from day {from} to day {to} is behind me. {lastText}
        </p>
        <a className="go" href="#file">
          Load my next block
        </a>
      </section>
    )
  return (
    <section className="next" aria-label="Next session">
      <h2>
        Day {next.day} <span className="type">{next.type}</span>
      </h2>
      <p className="when">Next session. {lastText}</p>
      <dl>
        {next.skill && (
          <div>
            <dt>Skill first</dt>
            <dd>{[next.skill.name, next.skill.target].filter(Boolean).join(', ')}</dd>
          </div>
        )}
        {next.lifts.length > 0 && (
          <div>
            <dt>Top set</dt>
            <dd className="big">
              {setsOf(next).map((s) => (
                <span key={s}>{s}</span>
              ))}
            </dd>
          </div>
        )}
        {headings(next).map(([name, lines]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              {lines.map((line, i) => (
                <span key={i}>{line}</span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <Link className="go" to={LOG_PATH}>
        {begun ? 'Go on with' : 'Start'} day {next.day}
      </Link>
    </section>
  )
}
