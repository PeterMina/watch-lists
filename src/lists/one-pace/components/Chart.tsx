import type { CSSProperties } from 'react'
import { useMedia } from '../../../shared/useMedia'
import type { Arc, OnePaceList } from '../model'
import { hereText, type Progress } from '../progress'
import { stopLabel, stopText, stopTitle } from '../text'
import '../chart.css'

interface Props {
  list: OnePaceList
  /** the arcs the switches show */
  arcs: Arc[]
  watched: ReadonlySet<string>
  progress: Progress
  onOpenArc: (a: Arc) => void
}

/** The same "random" number every time for the same island. */
const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}

/** An island's coast: a wobbly circle, r units across, around 0,0. */
function coast(seed: number, r: number) {
  const n = 9
  const at = (k: number) => {
    const a = ((k % n) / n) * 2 * Math.PI
    const d = r * (0.74 + 0.42 * rand(seed * 31 + (k % n)))
    return [Math.cos(a) * d * 1.18, Math.sin(a) * d * 0.86]
  }
  const mid = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`
  let d = `M${mid(at(n - 1), at(0))}`
  for (let k = 0; k < n; k++) d += `Q${at(k)[0].toFixed(1)} ${at(k)[1].toFixed(1)} ${mid(at(k), at(k + 1))}`
  return d + 'Z'
}

/** Island places in %: there and back across the chart, a little uneven, like a real voyage. */
function places(n: number, cols: number) {
  const rows = Math.ceil(n / cols)
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols)
    const k = i % cols
    const col = row % 2 ? cols - 1 - k : k
    return {
      x: ((col + 0.5 + (rand(i + 3) - 0.5) * 0.3) / cols) * (cols < 9 ? 88 : 92) + (cols < 9 ? 6 : 4),
      y: ((row + 0.42 + (k % 2 ? 0.17 : -0.12) + (rand(i + 50) - 0.5) * 0.12) / rows) * 92 + 5,
    }
  })
}

/** One smooth line through the islands from..to. */
function route(p: { x: number; y: number }[], from: number, to: number) {
  let d = `M${p[from].x} ${p[from].y}`
  for (let i = from; i < to; i++) {
    const [a, b, c, e] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]]
    d += `C${b.x + (c.x - a.x) / 6} ${b.y + (c.y - a.y) / 6} ${c.x - (e.x - b.x) / 6} ${c.y - (e.y - b.y) / 6} ${c.x} ${c.y}`
  }
  return d
}

function Ship() {
  return (
    <svg className="ship" viewBox="0 0 80 80" aria-hidden="true">
      <path className="wake" d="M4 70q9-7 18 0t18 0 18 0 18 0" />
      <path className="mast" d="M40 10v48M24 22v34" />
      <path className="flag" d="M40 10l15 5-15 5z" />
      <path className="sail" d="M42 24q17 11 0 28zM38 24q-11 13 0 28z" />
      <path className="sail" d="M26 28q9 9 0 22zM22 30q-10 9 0 20z" />
      <path className="hull" d="M10 55h58l8-6q-3 21-17 21H24Q13 68 10 55z" />
      <path className="stripe" d="M13 60h58" />
    </svg>
  )
}

/** A sea chart: an island for each arc (bigger arcs, bigger islands), drawn in colour once you've been there. */
export function Chart({ list, arcs, watched, progress: p, onOpenArc }: Props) {
  const phone = useMedia('(max-width: 700px)')
  const cols = phone ? 4 : 9
  const at = places(arcs.length, cols)
  const hereArc = p.next?.arc ?? null
  const here = hereArc ? arcs.indexOf(hereArc) : arcs.length - 1
  const seen = arcs.map((a) => a.items.filter((it) => watched.has(it.id)).length)
  return (
    <nav className="chart" aria-label="Arcs" style={{ '--rows': Math.ceil(arcs.length / cols) } as CSSProperties}>
      <div className="paper">
        <svg className="rose" viewBox="-100 -100 200 200" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d="M0 0V-900" transform={`rotate(${i * 22.5})`} />
          ))}
          <circle r="62" />
          <circle r="70" />
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 45}) scale(${i % 2 ? 0.66 : 1})`}>
              <path className="dark" d="M0-92L11-11 0 0z" />
              <path className="light" d="M0-92L-11-11 0 0z" />
            </g>
          ))}
        </svg>
        <span className="sea" aria-hidden="true">
          Grand Line
        </span>
        <svg className="route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {at.length > 1 && <path d={route(at, 0, at.length - 1)} />}
          {here > 0 && <path className="sailed" d={route(at, 0, here)} />}
        </svg>
        <ol>
          {arcs.map((a, i) => {
            const t = a.items.length
            const w = seen[i]
            const r = 19 + Math.min(17, Math.sqrt(t) * 2.7)
            const state = w === t ? 'done' : i === here ? 'here' : w ? 'part' : 'far'
            return (
              <li key={a.slug} className={state} style={{ left: `${at[i].x}%`, top: `${at[i].y}%` }}>
                <button type="button" title={stopTitle(a)} aria-label={stopLabel(a, w, t)} onClick={() => onOpenArc(a)}>
                  <svg viewBox="-50 -40 100 80" aria-hidden="true">
                    <path className="shoal" d={coast(i + 1, r + 9)} />
                    <path className="shoal" d={coast(i + 1, r + 5)} />
                    <path className="land" d={coast(i + 1, r)} />
                    {state !== 'far' && r > 24 && (
                      <path className="hills" d={`M-12 ${-r * 0.24}l6-9 6 9m-1.6-2.4l4.6-6 5.6 8.4`} />
                    )}
                  </svg>
                  <b>{stopText(a)}</b>
                  {(state === 'done' || state === 'here') && <span>{a.title.replace(/^.*\.\.\. /, '')}</span>}
                </button>
                {i === here && hereArc && <Ship />}
              </li>
            )
          })}
        </ol>
      </div>
      <p>
        {hereArc ? (
          <>
            <b>
              {p.arcsDone} of {p.arcsMain}
            </b>{' '}
            arcs done. {hereText(hereArc)}
          </>
        ) : (
          <>
            <b>All {list.storyArcCount}</b> arcs done.
          </>
        )}
      </p>
    </nav>
  )
}
