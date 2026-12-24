import type { CSSProperties } from 'react'
import { countable, type MarvelProgress, type MarvelState } from '../progress'
import '../gems.css'

type Point = [number, number]
const ring = (n: number, r: number, turn = 0, squash = 1): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * 2 * Math.PI - Math.PI / 2
    return [Math.cos(a) * r * (squash > 1 ? 1 / squash : 1), Math.sin(a) * r * (squash > 1 ? 1 : squash)]
  })

/** Six cuts of stone, each with its own ink. */
const GEMS: { ink: string; edge: Point[] }[] = [
  { ink: '#1f7bff', edge: [[-30, -46], [30, -46], [46, -30], [46, 30], [30, 46], [-30, 46], [-46, 30], [-46, -30]] },
  { ink: '#ffc400', edge: ring(10, 52, 0.5, 1.2) },
  { ink: '#ff2338', edge: [[-28, -44], [28, -44], [52, -12], [0, 54], [-52, -12]] },
  { ink: '#a03bff', edge: ring(6, 54) },
  { ink: '#12b957', edge: ring(10, 52, 0.5, 0.84) },
  { ink: '#ff7a00', edge: [[0, -56], [24, -28], [42, 8], [32, 38], [0, 52], [-32, 38], [-42, 8], [-24, -28]] },
] // prettier-ignore

/** Black (0) to the ink (0.5) to white (1). */
function shade(hex: string, l: number) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const to = l > 0.5 ? 255 : 0
  const t = Math.abs(l - 0.5) * 2
  return `rgb(${c.map((v) => Math.round(v + (to - v) * t)).join(' ')})`
}
const pts = (p: Point[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

function Facets({ edge, ink }: { edge: Point[]; ink: string }) {
  const table = edge.map(([x, y]): Point => [x * 0.55, y * 0.55])
  const n = edge.length
  return (
    <>
      {edge.map((a, i) => {
        const b = edge[(i + 1) % n]
        // light comes from the top left
        const angle = Math.atan2(a[1] + b[1], a[0] + b[0])
        const light = 0.44 + 0.3 * Math.cos(angle + Math.PI * 0.72) + (i % 2 ? 0.05 : -0.05)
        return <polygon key={i} points={pts([a, b, table[(i + 1) % n], table[i]])} fill={shade(ink, light)} />
      })}
      <polygon points={pts(table)} fill={shade(ink, 0.56)} />
      <polygon points={pts([table[n - 1], table[0], table[1], [0, 0]])} fill={shade(ink, 0.74)} />
    </>
  )
}

export function Gem({ i, full }: { i: number; full: number }) {
  const { ink, edge } = GEMS[i % GEMS.length]
  const top = 60 - 120 * full
  return (
    <svg className="gem" viewBox="-64 -64 128 128" aria-hidden="true">
      <defs>
        <clipPath id={`gem-fill-${i}`}>
          <rect x="-64" y={top} width="128" height="130" />
        </clipPath>
        <clipPath id={`gem-edge-${i}`}>
          <polygon points={pts(edge)} />
        </clipPath>
      </defs>
      <Facets edge={edge} ink="#6a6a72" />
      <g clipPath={`url(#gem-fill-${i})`}>
        <Facets edge={edge} ink={ink} />
      </g>
      {full > 0 && full < 1 && <path className="level" clipPath={`url(#gem-edge-${i})`} d={`M-64 ${top}H64`} />}
      {edge.map(([x, y], k) => (
        <path key={k} className="cut" d={`M${x} ${y}L${x * 0.55} ${y * 0.55}`} />
      ))}
      <polygon className="cut" points={pts(edge.map(([x, y]): Point => [x * 0.55, y * 0.55]))} />
      <polygon className="outline" points={pts(edge)} />
      {full > 0 && <path className="shine" d="M-26-30l12-6M-31-18l4-7" />}
    </svg>
  )
}

/** Six phases, six stones, like panels in a comic. Each stone fills with colour as you watch its phase. */
export function Gems({ p, state }: { p: MarvelProgress; state: MarvelState }) {
  const shown = p.sections.map((sec, i) => ({ sec, st: p.stats[i] })).filter((x) => !x.st.hidden)
  let k = 0
  return (
    <ol className="gems" aria-label="How full each part is">
      {shown.map(({ sec, st }) => {
        const before = sec.stop === 'Before'
        const i = before ? 9 : k++
        const full = st.count ? st.doneCount / st.count : 0
        return (
          <li
            key={sec.id}
            className={[full === 1 && 'full', st.current && 'now', full === 0 && 'unseen'].filter(Boolean).join(' ')}
            style={{ '--ink-of': GEMS[i % 6].ink, '--full': full } as CSSProperties}
          >
            <a href={`#${sec.id}`}>
              <Gem i={i} full={full} />
              <b>{before ? 'Before' : sec.id.startsWith('phase') ? `Phase ${sec.stop}` : `Part ${sec.stop}`}</b>
              <span>
                {st.doneCount} of {st.count}
              </span>
              <span className="titles" aria-hidden="true">
                {sec.items
                  .filter((t) => countable(state, t))
                  .map((t) => (
                    <i
                      key={t.id}
                      className={state.watched.has(t.id) ? 'on' : p.next?.id === t.id ? 'next' : undefined}
                    />
                  ))}
              </span>
            </a>
          </li>
        )
      })}
    </ol>
  )
}
