// Wood inlay, as on the screen of a Coptic church: a cross for each day, set between eight-pointed stars.

import { useId } from 'react'
import './inlay.css'

const SIZE = 24
const CROSS = 'M12 .7 14.9 3.8V9.1H20.2L23.3 12 20.2 14.9H14.9V20.2L12 23.3 9.1 20.2V14.9H3.8L.7 12 3.8 9.1H9.1V3.8Z'

/** The stars stand on the corners between the crosses, so those at the edge are cut in half. */
const corners = (cols: number, rows: number) =>
  Array.from({ length: (cols + 1) * (rows + 1) }, (_, i) => [
    (i % (cols + 1)) * SIZE,
    Math.floor(i / (cols + 1)) * SIZE,
  ])

const starsPath = (cols: number, rows: number) =>
  corners(cols, rows)
    .map(([x, y]) => {
      const points = Array.from({ length: 16 }, (_, i) => {
        const r = i % 2 ? 8.7 : 11.2
        const turn = (i * Math.PI) / 8
        return `${(x + r * Math.cos(turn)).toFixed(1)} ${(y + r * Math.sin(turn)).toFixed(1)}`
      })
      return `M${points.join(' ')}Z`
    })
    .join('')

interface Props {
  /** One for each day: is it watched? */
  days: readonly boolean[]
  /** Today's place in `days`, if it's here */
  today?: number
  cols?: number
}

/** A panel of the screen. The first day is at the top right, as Arabic reads. */
export function Inlay({ days, today, cols = 5 }: Props) {
  const id = useId()
  const at = (i: number) => [(cols - 1 - (i % cols)) * SIZE, Math.floor(i / cols) * SIZE]
  const rows = Math.ceil(days.length / cols)
  return (
    <svg className="inlay" viewBox={`0 0 ${cols * SIZE} ${rows * SIZE}`} aria-hidden="true">
      <path className="stars" d={starsPath(cols, rows)} />
      {corners(cols, rows).map(([x, y]) => (
        <circle key={`${x} ${y}`} className="dot" cx={x} cy={y} r="1.7" />
      ))}
      <radialGradient id={id}>
        <stop stopColor="#ffd98a" stopOpacity=".95" />
        <stop offset=".4" stopColor="#f0a03a" stopOpacity=".55" />
        <stop offset="1" stopColor="#e07a1c" stopOpacity="0" />
      </radialGradient>
      {days.map(
        (watched, i) =>
          watched && (
            <circle
              key={i}
              className="shine"
              cx={at(i)[0] + SIZE / 2}
              cy={at(i)[1] + SIZE / 2}
              r={SIZE * 0.95}
              fill={`url(#${id})`}
            />
          ),
      )}
      {days.map((watched, i) => (
        <path
          key={i}
          className={['day', watched && 'in', i === today && 'today'].filter(Boolean).join(' ')}
          transform={`translate(${at(i).join(' ')})`}
          d={CROSS}
        />
      ))}
    </svg>
  )
}

interface TickProps {
  watched: boolean
  onTick: () => void
  /** What it's the tick of, for screen readers */
  label: string
  /** Words beside it that everyone sees */
  children?: string
}

/** The tick: an empty place in the wood, and the ivory cross that fits in it. */
export function Tick({ watched, onTick, label, children }: TickProps) {
  return (
    <label className="tick">
      <input type="checkbox" checked={watched} onChange={onTick} aria-label={label} />
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <path d={CROSS} />
      </svg>
      {children && <span aria-hidden="true">{children}</span>}
    </label>
  )
}
