import type { CSSProperties, ReactNode } from 'react'
import { useMedia } from '../../../shared/useMedia'
import type { ConanList } from '../model'
import type { ArcStat, ConanProgress } from '../progress'
import tokyoTower from '../photos/tokyo-tower.webp'
import '../board.css'

/** The part of the Tokyo photo on each arc's picture: x and y in %. */
const CROPS = [
  [71.5, 47], [57, 66], [80, 62], [22, 74], [67, 88], [96, 70], [46, 68],
  [72, 20], [35, 76], [74, 76], [12, 70], [61, 80], [88, 84],
] // prettier-ignore
const TILT = [-4, 3, -2, 5, -3, 2, -5, 4, -2, 3, -4, 2, -3]

/** Where each picture's pin is, in % of the board. It goes right, then back left, so the string has a way to go. */
function pinPlaces(n: number, cols: number) {
  const rows = Math.ceil(n / cols)
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols)
    const across = i % cols
    const col = row % 2 ? cols - 1 - across : across
    return { x: ((col + 0.5) / cols) * 100, y: ((row + (across % 2 ? 0.14 : 0.03)) / rows) * 100 }
  })
}

/** An arc that shows only movies and extras is solved when those are ticked. */
const solved = (s: ArcStat) => s.done || (!s.eps && s.nf > 0 && s.doneFilms === s.nf)

interface Props {
  list: ConanList
  p: ConanProgress
  /** the papers at the top of the board */
  children: ReactNode
}

/** A detective's board: a picture for each arc, joined by red string as far as you've got. Solved arcs get a stamp. */
export function Board({ list, p, children }: Props) {
  const small = useMedia('(max-width: 760px)')
  const arcs = list.arcs.map((a, i) => ({ a, i, s: p.arcs[i] })).filter((x) => !x.s.hidden)
  const pins = pinPlaces(arcs.length, small ? 3 : 7)
  const here = arcs.findIndex((x) => x.s.current)
  const line = (from: number) => {
    const [a, b] = [pins[from], pins[from + 1]]
    return `M${a.x} ${a.y}Q${(a.x + b.x) / 2} ${Math.max(a.y, b.y) + 3} ${b.x} ${b.y}`
  }
  const rows = Math.ceil(arcs.length / (small ? 3 : 7))
  const strung = (k: number) => (here < 0 ? solved(arcs[k].s) : k < here)
  return (
    <div className="board">
      <div className="papers" aria-live="polite">
        {children}
      </div>
      <ol className="pics" aria-label="Arcs on the board" style={{ '--rows': rows } as CSSProperties}>
        {arcs.map(({ a, i, s }, k) => (
          <li
            key={i}
            className={solved(s) ? 'done' : s.current ? 'current' : s.doneEps + s.doneFilms ? 'open' : 'cold'}
            style={
              { left: `${pins[k].x}%`, top: `${pins[k].y}%`, '--tilt': `${TILT[i % TILT.length]}deg` } as CSSProperties
            }
          >
            <a
              href={`#arc-${i + 1}`}
              aria-label={`Arc ${i + 1}: ${a.title}. ${s.eps ? `${s.doneEps} of ${s.eps} episodes` : `${s.doneFilms} of ${s.nf} movies and extras`}`}
            >
              <span
                className="pic"
                style={{
                  backgroundImage: `url(${tokyoTower})`,
                  backgroundPosition: `${CROPS[i % CROPS.length][0]}% ${CROPS[i % CROPS.length][1]}%`,
                }}
              >
                {solved(s) && <b className="stamp">Solved</b>}
                {!s.doneEps && !s.doneFilms && !s.current && <b className="what">?</b>}
              </span>
              <span className="name">
                <b>{i + 1}</b> {a.title}
              </span>
            </a>
          </li>
        ))}
        {arcs.length % (small ? 3 : 7) > 0 && (
          <li className={rows % 2 ? 'note right' : 'note'} aria-hidden="true">
            Only one truth prevails.
          </li>
        )}
        <li className="string" aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            {arcs.slice(1).map((_, k) => (
              <path key={k} d={line(k)} className={strung(k) ? 'on' : undefined} />
            ))}
          </svg>
          {pins.map((q, k) => (
            <i key={k} style={{ left: `${q.x}%`, top: `${q.y}%` }} />
          ))}
        </li>
      </ol>
    </div>
  )
}
