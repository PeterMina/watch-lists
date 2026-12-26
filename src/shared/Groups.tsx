import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router'
import { spansOf } from './spans'
import './groups.css'

export interface GroupInfo {
  id: string
  name: string
  /** Beside the name */
  side: ReactNode
  /** What it shows while it's closed */
  posters: ReactNode
  /** What it shows when I press its name */
  cards?: ReactNode
  /** Its name goes to a page, and nothing opens here */
  to?: string
}
/** Groups that stand side by side, and how much of the row each one takes */
export type Row = { span: number; group: GroupInfo }[]

/** Groups of posters. Press a name, and its cards come instead of the posters. */
export function Groups({ rows }: { rows: Row[] }) {
  const [open, setOpen] = useState<readonly string[]>([])
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((one) => one !== id) : [...o, id]))
  return (
    <div className="groups">
      {rows.flatMap((row) => {
        const isOpen = row.map(({ group }) => open.includes(group.id))
        const spans = spansOf(
          row.map((r) => r.span),
          isOpen,
        )
        return row.map(({ group }, i) => (
          <Group key={group.id} {...group} span={spans[i]} open={isOpen[i]} onToggle={() => toggle(group.id)} />
        ))
      })}
    </div>
  )
}

interface Props extends GroupInfo {
  span: number
  open: boolean
  onToggle: () => void
}

function Group({ id, name, side, posters, cards, to, span, open, onToggle }: Props) {
  const box = useRef<HTMLElement>(null)

  /** From the end of the cards: close it, and go back to its name if that is off the screen. */
  const closeHere = () => {
    const above = box.current!.getBoundingClientRect().top < 0
    flushSync(onToggle)
    if (above) box.current!.scrollIntoView({ block: 'start', behavior: 'instant' })
    box.current!.querySelector('button')!.focus({ preventScroll: true })
  }

  return (
    <section
      ref={box}
      className={`one-group g-${id.replace(/\s+/g, '-')}`}
      aria-label={name}
      style={{ '--span': span } as CSSProperties}
    >
      <div className="group-head">
        <h2>
          {to ? (
            <Link to={to}>
              {name}
              <Arrow d="M9 5l7 7-7 7" />
            </Link>
          ) : (
            <button type="button" aria-expanded={open} onClick={onToggle}>
              {name}
              <Arrow d="M5 9l7 7 7-7" />
            </button>
          )}
        </h2>
        <div className="side">{side}</div>
      </div>
      {open ? (
        <>
          {cards}
          <button type="button" className="group-close" onClick={closeHere}>
            Close {name}
          </button>
        </>
      ) : (
        posters
      )}
    </section>
  )
}

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
)
