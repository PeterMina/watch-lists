import { useDay } from '../shared/clock'
import { joinAnd, plural } from '../shared/format'
import { useStoredState } from '../shared/storage'
import { LISTS, streakOf, type StripDay } from './model'
import { parseState, STORAGE_KEY, type StreakState } from './state'
import './streak.css'

const asIs = (s: StreakState) => s
const look = (list: string) =>
  Object.hasOwn(LISTS, list) ? LISTS[list as keyof typeof LISTS] : { name: 'another list', color: '#566171' }

/** A slanted slice of the strip: how wide, the space after it, how high, and how far the top leans over. */
const [WIDE, SPACE, HIGH, LEAN] = [25, 5, 84, 14]
const DAYS = 14

/** The part of a slice between two heights */
function points(top: number, bottom: number, inset = 0) {
  const x = (y: number) => LEAN * (1 - y / HIGH)
  const corner = (left: number, y: number) => `${(left + x(y)).toFixed(2)},${y.toFixed(2)}`
  const [l, r] = [inset, WIDE - inset]
  return [corner(l, top), corner(r, top), corner(r, bottom), corner(l, bottom)].join(' ')
}

const longName = (day: string) =>
  new Date(`${day}T12:00`)
    .toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    .replace(',', '')

function Slice({ at, d, isToday }: { at: number; d: StripDay; isToday: boolean }) {
  const lists = d.lists.map(look)
  const what = lists.length ? joinAnd(lists.map((l) => l.name)) : isToday ? 'nothing yet' : 'nothing'
  const kind = lists.length ? undefined : isToday ? 'open' : d.early ? 'early' : 'missed'
  const part = HIGH / lists.length
  return (
    <g className={kind} transform={`translate(${at * (WIDE + SPACE)} 0)`}>
      <title>{`${isToday ? 'Today' : longName(d.day)}: ${what}`}</title>
      {lists.length ? (
        lists.map((l, i) => (
          <polygon key={i} points={points(i * part + (i ? 1.5 : 0), (i + 1) * part)} fill={l.color} />
        ))
      ) : (
        <polygon points={kind === 'missed' ? points(0, HIGH) : points(1, HIGH - 1, 1)} />
      )}
      <text x={WIDE / 2 + 1} y={HIGH + 18} className={isToday ? 'now' : undefined}>
        {d.letter}
      </text>
    </g>
  )
}

/** Days in a row with something ticked on any list, and the last two weeks: each day in the colours of its lists. */
export function Streak() {
  const [{ days }] = useStoredState(STORAGE_KEY, parseState, asIs)
  const day = useDay()
  const { now, longest, today, strip } = streakOf(days, day)
  const ticked = strip.filter((d) => d.lists.length).length

  return (
    <section className="streak" aria-label="Streak">
      <p className="run">
        <b>{now}</b> <span>{now === 1 ? 'day' : 'days'} in a row</span>
      </p>
      <svg
        viewBox={`0 0 ${DAYS * (WIDE + SPACE) + LEAN} ${HIGH + 22}`}
        role="img"
        aria-label={`The last ${plural(DAYS, 'day')}: something ticked on ${ticked} of them`}
      >
        {strip.map((d, i) => (
          <Slice key={d.day} at={i} d={d} isToday={d.day === day} />
        ))}
      </svg>
      <p className="say">
        {!today
          ? `Tick one thing today and it's ${now + 1}.`
          : now === 1
            ? "Today counts. Tick one thing tomorrow and it's 2."
            : 'Today counts.'}
        {longest > 1 && ` Longest so far: ${longest}.`}
      </p>
    </section>
  )
}
