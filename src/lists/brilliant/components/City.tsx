import type { CSSProperties } from 'react'
import { useMedia } from '../../../shared/useMedia'
import { countText, doneIn, type NextCourse, type Path } from '../model'
import { Guide } from './Guide'
import '../city.css'

interface Props {
  paths: Path[]
  watched: ReadonlySet<string>
  next: NextCourse | null
  onShow: (p: Path) => void
}

/** How high one block is */
export const UP = 25
/** Solid when the course is done, glass until then. */
export function Block({ y, solid }: { y: number; solid: boolean }) {
  return (
    <g className={solid ? 'solid' : 'glass'} transform={`translate(0 ${y})`}>
      <path className="left" d="M3 21 40 39.5V63L3 44.5Z" />
      <path className="right" d="M77 21 40 39.5V63L77 44.5Z" />
      <path className="top" d="M40 2.5 77 21 40 39.5 3 21Z" />
    </g>
  )
}

/** Rows of towers: every other row stands between the towers of the row behind it. */
function spots(n: number, rows: number[]) {
  const out: { x: number; row: number }[] = []
  const most = Math.max(...rows)
  rows.forEach((count, row) => {
    for (let k = 0; k < count && out.length < n; k++) out.push({ x: 50 + ((k - (count - 1) / 2) / most) * 100, row })
  })
  return out
}

/** The city: a tower for each path, a block for each course. Your cube stands where the next block goes. */
export function City({ paths, watched, next, onShow }: Props) {
  const phone = useMedia('(max-width: 760px)')
  const rows = phone ? [3, 2, 3, 2, 3] : [4, 5, 4]
  const at = spots(paths.length, rows)
  return (
    <ul className="city" aria-label="Every path as a tower" style={{ '--rows': rows.length } as CSSProperties}>
      {paths.map((p, i) => {
        const n = p.courses.length
        const done = doneIn(p, watched)
        const here = next?.path === p
        return (
          <li
            key={p.id}
            className={[p.subject.toLowerCase(), done > 0 && 'started', here && 'here'].filter(Boolean).join(' ')}
            style={{ left: `${at[i].x}%`, '--row': at[i].row } as CSSProperties}
          >
            <button type="button" onClick={() => onShow(p)} aria-label={`${p.name}: ${countText(p, done)}`}>
              <svg viewBox={`-22 ${-n * UP} 124 ${n * UP + 72}`} aria-hidden="true">
                <path className="tile" d="M40-9 100 21 40 51-20 21Z" />
                {p.courses.map((c, k) => (
                  <Block key={c.slug} y={-(k + 1) * UP + 1} solid={k < done} />
                ))}
              </svg>
              {here && (
                <span className="cube" style={{ bottom: `calc(var(--w) / 124 * ${done * UP + 28} + 1.9em)` }}>
                  <Guide />
                </span>
              )}
              <b>{p.name}</b>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
