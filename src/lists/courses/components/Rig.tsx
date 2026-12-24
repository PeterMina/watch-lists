import type { Lamp } from '../model'
import { lampAt, RIG } from './rigPlaces'

const BULB = { off: '#33424f', half: '#a98a3a', on: '#fff1c4' }
const RIM = { off: '#71808f', half: '#e4b73f', on: '#e4b73f' }
/** The bars across the truss */
const braces = (width: number) =>
  Array.from({ length: Math.ceil(width / 20) }, (_, i) => `M${i * 20} 18l10-14 10 14`).join('')

interface Props {
  lamps: readonly Lamp[]
  /** What the lamps say. Without it they're only decoration. */
  label?: string
  /** How wide the drawing is: a wider truss has smaller lamps on it. */
  width?: number
  className?: string
}

/** The stage's lamps, one for each part of the course. */
export function Rig({ lamps, label, width = RIG, className = '' }: Props) {
  const meaning = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }
  return (
    <svg className={`rig ${className}`} viewBox={`0 0 ${width} 62`} {...meaning}>
      <path d={`M0 4H${width}M0 18H${width}`} stroke="#71808f" strokeWidth="3" />
      <path d={braces(width)} stroke="#53626f" strokeWidth="1.5" fill="none" />
      {lamps.map((lamp, i) => {
        const { x, turn } = lampAt(i, lamps.length, width)
        return (
          <g key={i} transform={`translate(${x} 18)`}>
            <rect x="-2" width="4" height="10" fill="#71808f" />
            <g transform={`rotate(${-turn} 0 12)`}>
              <path d="M-9 10h18l5 25h-28z" fill="#0f1822" stroke="#71808f" strokeWidth="1.5" />
              <ellipse cy="35" rx="14" ry="5" fill={BULB[lamp]} stroke={RIM[lamp]} strokeWidth="1.5" />
            </g>
          </g>
        )
      })}
    </svg>
  )
}
