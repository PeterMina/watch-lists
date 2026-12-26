import { useState, type CSSProperties, type ReactNode } from 'react'
import { To } from './To'
import './posters.css'

export interface Poster {
  id: string
  /** A page of this site, or the address of another one */
  to: string
  className?: string
  style?: CSSProperties
  art: ReactNode
  name: string
  /** The name's language, when it isn't English */
  lang?: string
  /** What the open one says under its name */
  peek: ReactNode
  /** How much of it is done, from 0 to 1 */
  line?: number
}

interface Props {
  label: string
  posters: Poster[]
  /** The one that stands open while I point at none */
  now: string
  onOver?: (id: string | null) => void
}

/** Posters side by side, cut like the slices of the home page. One stands open; the one I point at opens instead. */
export function Posters({ label, posters, now, onOver }: Props) {
  const [over, setOver] = useState<string | null>(null)
  const on = over ?? now
  const point = (id: string | null) => {
    if (id === over) return
    setOver(id)
    onOver?.(id)
  }
  return (
    <nav className="posters" aria-label={label} onPointerLeave={() => point(null)}>
      {posters.map((p) => (
        <To
          key={p.id}
          to={p.to}
          className={['world', p.className, p.id === on && 'on'].filter(Boolean).join(' ')}
          style={p.style}
          // a finger opens nothing: its tap goes straight to the page. It gives the focus too, but not visibly.
          onPointerOver={(e) => e.pointerType === 'mouse' && point(p.id)}
          onFocus={(e) => e.currentTarget.matches(':focus-visible') && point(p.id)}
          onBlur={() => point(null)}
        >
          <span className="art" aria-hidden="true">
            {p.art}
          </span>
          <span className="name" lang={p.lang}>
            {p.name}
          </span>
          <span className="peek">{p.peek}</span>
          {p.line !== undefined && <i className="line" style={{ width: `${100 * p.line}%` }} />}
        </To>
      ))}
    </nav>
  )
}
