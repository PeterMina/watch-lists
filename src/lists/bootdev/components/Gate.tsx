import { useMedia } from '../../../shared/useMedia'
import { isFinished, type Step } from '../model'
import '../gate.css'

interface Shape {
  w: number
  h: number
  /** half the width of the doorway */
  inner: number
  /** how thick the stones are */
  thick: number
  /** where the round part starts */
  cy: number
}
const WIDE: Shape = { w: 1100, h: 730, inner: 330, thick: 74, cy: 418 }
const PHONE: Shape = { w: 390, h: 590, inner: 158, thick: 30, cy: 196 }

/** Stones on each side, then over the top: for 24 that is 6 up, 12 around, 6 down. */
function stones({ w, h, inner, thick, cy }: Shape, n: number) {
  const side = Math.round(n / 4)
  const top = n - side * 2
  const cx = w / 2
  const tall = (h - cy) / side
  const gap = thick * 0.045
  const out: { d: string; x: number; y: number }[] = []
  const pillar = (x: number, k: number) => {
    const y = h - tall * (k + 1)
    out.push({
      d: `M${x + gap} ${y + gap}h${thick - gap * 2}v${tall - gap * 2}h${-(thick - gap * 2)}z`,
      x: x + thick / 2,
      y: y + tall / 2,
    })
  }
  for (let k = 0; k < side; k++) pillar(cx - inner - thick, k)
  for (let k = 0; k < top; k++) {
    const a = Math.PI + (k / top) * Math.PI
    const b = Math.PI + ((k + 1) / top) * Math.PI
    // the key of the arch, or the two stones that share its place, stand out a little
    const r2 = inner + thick + (Math.abs(k - (top - 1) / 2) < 1 ? thick * 0.16 : 0)
    const at = (r: number, t: number, g: number) =>
      `${(cx + Math.cos(t + g / r) * r).toFixed(1)} ${(cy + Math.sin(t + g / r) * r).toFixed(1)}`
    const [r, R] = [inner + gap, r2 - gap]
    out.push({
      d: `M${at(r, a, gap)}A${r} ${r} 0 0 1 ${at(r, b, -gap)}L${at(R, b, -gap)}A${R} ${R} 0 0 0 ${at(R, a, gap)}Z`,
      x: cx + Math.cos((a + b) / 2) * (inner + thick / 2),
      y: cy + Math.sin((a + b) / 2) * (inner + thick / 2),
    })
  }
  for (let k = side - 1; k >= 0; k--) pillar(cx + inner, k)
  return out
}

export const Torch = ({ side }: { side: 'left' | 'right' }) => (
  <div className={`torch ${side}`}>
    <svg viewBox="0 0 60 150">
      <g className="flame">
        <path
          d="M30 2C40 22 52 34 50 56 49 72 41 80 30 80S11 72 10 56C9 42 20 34 22 22c4 5 6 9 6 14C31 26 32 14 30 2z"
          fill="#ff8a1f"
        />
        <path
          d="M31 24c5 12 12 20 11 33-1 11-6 17-12 17s-12-6-12-16c0-9 7-14 8-22 3 3 4 6 4 10 2-7 2-14 1-22z"
          fill="#ffc53d"
        />
        <path d="M30 46c4 6 7 10 6 17-1 6-3 9-6 9s-6-3-6-8c0-6 4-10 6-18z" fill="#fff3c4" />
      </g>
      <path d="M12 76h36l-6 16H18z" fill="#5b3714" stroke="#c98f4a" strokeWidth="2" />
      <path d="M25 92h10l-3 50h-4z" fill="#3a2410" stroke="#8a5a28" strokeWidth="1.5" />
      <path d="M20 110h20v7H20z" fill="#8a5a28" />
    </svg>
  </div>
)

/** The gate you go through: a stone for every step of the path. A finished one lights up. */
export function Gate({ steps, watched, here }: { steps: Step[]; watched: ReadonlySet<string>; here?: string }) {
  const phone = useMedia('(max-width: 760px)')
  const shape = phone ? PHONE : WIDE
  const { w, h, inner, cy } = shape
  const cx = w / 2
  const lit = steps.filter((s) => isFinished(s, watched)).length
  return (
    <div className="gate" aria-hidden="true">
      <svg viewBox={`0 0 ${w} ${h}`}>
        <defs>
          <radialGradient id="gate-in" cx=".5" cy="1.02" r=".95">
            <stop offset="0" stopColor="#f0b13a" stopOpacity={0.22 + (0.6 * lit) / steps.length} />
            <stop offset=".4" stopColor="#8a4f14" stopOpacity={0.2 + (0.4 * lit) / steps.length} />
            <stop offset="1" stopColor="#0000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="gate-dark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#07080d" />
            <stop offset="1" stopColor="#12131c" />
          </linearGradient>
        </defs>
        {['url(#gate-dark)', 'url(#gate-in)'].map((fill) => (
          <path
            key={fill}
            d={`M${cx - inner} ${h}V${cy}A${inner} ${inner} 0 0 1 ${cx + inner} ${cy}V${h}Z`}
            fill={fill}
          />
        ))}
        {/* steps going down behind the doorway */}
        {[0, 1, 2, 3].map((k) => (
          <path
            key={k}
            className="stair"
            d={`M${cx - inner * (0.98 - k * 0.09)} ${h - 10 - k * 15}H${cx + inner * (0.98 - k * 0.09)}`}
            opacity={0.7 - k * 0.15}
          />
        ))}
        {stones(shape, steps.length).map(({ d, x, y }, i) => {
          const s = steps[i]
          const state = isFinished(s, watched) ? 'lit' : s.id === here ? 'here' : ''
          return (
            <g key={s.id} className={`stone ${state}`}>
              <path className={`s${i % 4}`} d={d} />
              <text x={x} y={y}>
                {i + 1}
              </text>
            </g>
          )
        })}
      </svg>
      <Torch side="left" />
      <Torch side="right" />
    </div>
  )
}
