import { useRef, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import './fold.css'

interface Props {
  id: string
  open: boolean
  onOpen: (id: string, open: boolean) => void
  /** what always shows; a tap on it opens and closes the chapter */
  head: ReactNode
  /** for the button inside: "arc 3" makes it say "Close arc 3" */
  name: string
  children: ReactNode
}

/** A chapter that opens and closes. It goes inside the <section> that has the chapter's id. */
export function Fold({ id, open, onOpen, head, name, children }: Props) {
  const box = useRef<HTMLDetailsElement>(null)

  /** From deep inside: close it, and go back to its title if that is off the screen. */
  const closeHere = () => {
    const details = box.current!
    const section = details.closest('section')!
    const above = section.getBoundingClientRect().top < (parseFloat(getComputedStyle(section).scrollMarginTop) || 0)
    flushSync(() => onOpen(id, false))
    if (above) section.scrollIntoView({ block: 'start', behavior: 'instant' })
    details.querySelector('summary')!.focus({ preventScroll: true })
  }

  return (
    <details ref={box} className="fold" open={open} onToggle={(e) => onOpen(id, e.currentTarget.open)}>
      <summary>
        {head}
        <svg className="fold-arrow" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 9l7 7 7-7" />
        </svg>
      </summary>
      <div className="fold-body">
        {children}
        <button type="button" className="fold-close" aria-label={`Close ${name}`} onClick={closeHere}>
          Close<span> {name}</span>
        </button>
      </div>
    </details>
  )
}
