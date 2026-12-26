import { useDay } from '../shared/clock'
import { joinAnd, weekdayText } from '../shared/format'
import { trainedOn } from '../lists/kholysthenics/model'
import { useLog } from '../lists/kholysthenics/state'
import { useStoredState } from '../shared/storage'
import { useSync } from '../sync/context'
import { LISTS, streakOf, type StripDay } from './model'
import { parseState, STORAGE_KEY, type StreakState } from './state'
import './streak.css'

const asIs = (s: StreakState) => s
const another = { name: 'another list', color: '#566171' }
function look(list: string, isMe: boolean) {
  if (!Object.hasOwn(LISTS, list)) return another
  const known = LISTS[list as keyof typeof LISTS]
  return isMe || !('onlyMe' in known) ? known : another
}

/** A slanted slice of the strip: how wide, the space after it, how high, and how far the top leans over. */
const [WIDE, SPACE, HIGH, LEAN] = [25, 5, 84, 14]
/** A missed day is only this high, so it looks missed without colours too. */
const LOW = 10

/** The part of a slice between two heights */
function points(top: number, bottom: number, inset = 0) {
  const x = (y: number) => LEAN * (1 - y / HIGH)
  const corner = (left: number, y: number) => `${(left + x(y)).toFixed(2)},${y.toFixed(2)}`
  const [l, r] = [inset, WIDE - inset]
  return [corner(l, top), corner(r, top), corner(r, bottom), corner(l, bottom)].join(' ')
}

function Slice({ at, d, isToday, isMe }: { at: number; d: StripDay; isToday: boolean; isMe: boolean }) {
  const lists = d.lists.map((l) => look(l, isMe))
  const what = lists.length ? joinAnd(lists.map((l) => l.name)) : isToday ? 'nothing yet' : 'nothing'
  const kind = lists.length ? undefined : isToday ? 'open' : d.early ? 'early' : 'missed'
  const part = HIGH / lists.length
  const name = `${isToday ? 'Today' : weekdayText(d.day)}: ${what}`
  return (
    <g className={kind} role="listitem" aria-label={name} transform={`translate(${at * (WIDE + SPACE)} 0)`}>
      <title>{name}</title>
      {lists.length ? (
        lists.map((l, i) => (
          <polygon key={i} points={points(i * part + (i ? 1.5 : 0), (i + 1) * part)} fill={l.color} />
        ))
      ) : (
        <polygon points={kind === 'missed' ? points(HIGH - LOW, HIGH) : points(1, HIGH - 1, 1)} />
      )}
      <text x={WIDE / 2 + 1} y={HIGH + 18} className={isToday ? 'now' : undefined} aria-hidden="true">
        {d.letter}
      </text>
    </g>
  )
}

/** Days in a row with something ticked on any list, and the last two weeks: each day in the colours of its lists. */
export function Streak() {
  const [{ days }] = useStoredState(STORAGE_KEY, parseState, asIs)
  const day = useDay()
  const { isMe } = useSync()
  const log = useLog()
  // a day I trained counts like a tick, from the day the streak began. It's read from the workouts, never saved here.
  const trained = isMe ? trainedOn(log, days[0]?.slice(0, 10) ?? day).map((d) => `${d} khol`) : []
  const { now, longest, today, strip } = streakOf([...days, ...trained], day)

  return (
    <section className="streak" aria-label="Streak">
      <p className="run">
        <b>{now}</b> <span>{now === 1 ? 'day' : 'days'} in a row</span>
      </p>
      <svg
        viewBox={`0 0 ${strip.length * (WIDE + SPACE) + LEAN} ${HIGH + 22}`}
        role="list"
        aria-label={`The last ${strip.length} days`}
      >
        {strip.map((d, i) => (
          <Slice key={d.day} at={i} d={d} isToday={d.day === day} isMe={isMe} />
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
