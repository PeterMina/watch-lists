import { platesOf, type PlateKg } from '../model'

/** Competition plates: their colour, and how big they are in the drawing. The small ones say so in dark ink. */
const LOOK: Record<PlateKg, { color: string; r: number; ink?: string }> = {
  25: { color: '#d1262e', r: 100 },
  20: { color: '#1f5fb3', r: 100 },
  15: { color: '#e8b923', r: 90, ink: '#14181d' },
  10: { color: '#2e8b47', r: 76 },
  5: { color: '#f4f6f8', r: 60, ink: '#14181d' },
  2.5: { color: '#6b7480', r: 46 },
  1.25: { color: '#6b7480', r: 38 },
}

/** `behind`: another plate hides its left side, so the number moves to the edge you can see. */
function Disc({ kg, cx, cy, behind }: { kg: PlateKg; cx: number; cy: number; behind?: boolean }) {
  const { color, r, ink = '#fff' } = LOOK[kg]
  const words = { className: 'kg', fill: ink, textAnchor: 'middle', dominantBaseline: 'central' } as const
  const at = { cx, cy }
  return (
    <g>
      <circle {...at} r={r} fill={color} />
      <circle {...at} r={r - 1.5} fill="none" stroke="#000" strokeOpacity=".28" strokeWidth="3" />
      <circle {...at} r={r * 0.86} fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="2" />
      <circle {...at} r={r * 0.42} fill="#000" fillOpacity=".16" />
      <circle {...at} r={r * 0.42} fill="none" stroke="#000" strokeOpacity=".25" strokeWidth="2" />
      {behind ? (
        <text {...words} x={cx + r * 0.76} y={cy - 6} fontSize="30">
          {kg}
        </text>
      ) : (
        <>
          <text {...words} x={cx - r * 0.64} y={cy} fontSize={r * 0.42}>
            {kg}
          </text>
          <text {...words} x={cx + r * 0.64} y={cy} fontSize={r * 0.34}>
            KG
          </text>
        </>
      )}
      <circle {...at} r="13" fill="#0b0d10" />
      <circle {...at} r="14.5" fill="none" stroke="#c9ced4" strokeWidth="3" />
    </g>
  )
}

/** The chain of a dip belt, from the top of the drawing down to `to`. One link faces you, the next is seen from its side. */
function Chain({ x, to }: { x: number; to: number }) {
  const links = []
  for (let y = to, face = true; y > -26; y -= face ? 15 : 19, face = !face)
    links.unshift(
      face ? (
        <g key={y} fill="none">
          <rect x={x - 6.5} y={y - 25} width="13" height="25" rx="6.5" stroke="#0b0d10" strokeWidth="7.5" />
          <rect x={x - 6.5} y={y - 25} width="13" height="25" rx="6.5" stroke="#aab2bb" strokeWidth="4.5" />
        </g>
      ) : (
        <rect
          key={y}
          x={x - 2.8}
          y={y - 22}
          width="5.6"
          height="22"
          rx="2.8"
          fill="#7d8690"
          stroke="#0b0d10"
          strokeWidth="1.5"
        />
      ),
    )
  return <>{links}</>
}

/** This weight in plates, hanging on a chain, the heaviest at the back. `drop`: how long the chain is. */
export function Hang({ kg, drop, label }: { kg: number; drop: number; label?: string }) {
  const plates = platesOf(kg)
  const behind = plates.length - 1
  const y = drop + 100
  return (
    <svg
      className="hang"
      viewBox={`0 0 ${230 + Math.max(behind, 0) * 46} ${y + 104}`}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {plates.map((p, i) => (
        <Disc key={i} kg={p} cx={115 + (behind - i) * 46} cy={y - (behind - i) * 8} behind={i < behind} />
      ))}
      <Chain x={115} to={y + 5} />
    </svg>
  )
}

/** One plate, seen from the front */
export const Plate = ({ kg }: { kg: PlateKg }) => (
  <svg className="plate" viewBox="0 0 204 204" aria-hidden="true">
    <Disc kg={kg} cx={102} cy={102} />
  </svg>
)

/** The plates from the side, as they sit on a bar, small enough for a line of text */
export const SidePlates = ({ kg }: { kg: number }) => (
  <span className="side" aria-hidden="true">
    <i />
    {platesOf(kg).map((p, i) => (
      <i key={i} style={{ background: LOOK[p].color, width: p >= 15 ? 8 : 6, height: Math.round(LOOK[p].r * 0.26) }} />
    ))}
  </span>
)
