import { useLayoutEffect, useRef } from 'react'
import type { Book, Place } from '../model'
import { bookStyle } from './bookStyle'

interface Props {
  book: Book
  finished?: boolean
  open: boolean
  onToggle: (id: string) => void
  onMove: (id: string, to: Place) => void
  onRemove: (id: string) => void
}

/** A book on a shelf. Click it to take it down: a card says what you can do with it. */
export function Spine({ book, finished = false, open, onToggle, onMove, onRemove }: Props) {
  const spine = useRef<HTMLButtonElement>(null)
  const card = useRef<HTMLDivElement>(null)

  // the card hangs over the middle of its book, and never leaves the shelf
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const b = spine.current!
      const shelf = b.closest<HTMLElement>('.shelf')!
      const c = card.current!
      const left = Math.min(b.offsetLeft + b.offsetWidth / 2 - c.offsetWidth / 2, shelf.offsetWidth - c.offsetWidth - 4)
      c.style.left = `${Math.max(4, left)}px`
      c.style.top = `${b.offsetTop - 10 + b.offsetHeight * 0.42}px`
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [open])

  return (
    <div
      className="slot"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        onToggle(book.id)
        spine.current?.focus()
      }}
    >
      <button
        ref={spine}
        type="button"
        className="spine"
        id={`book-${book.id}`}
        aria-expanded={open}
        style={bookStyle(book)}
        onClick={() => onToggle(book.id)}
      >
        <span>{book.name}</span>
      </button>
      {open && (
        <div ref={card} className="pop" role="group" aria-label={book.name}>
          <h3>{book.name}</h3>
          {book.by && <p>{book.by}</p>}
          <div className="acts">
            {finished ? (
              <button type="button" className="btn" onClick={() => onMove(book.id, 'shelf')}>
                Not finished
              </button>
            ) : (
              <>
                <button type="button" className="btn main" onClick={() => onMove(book.id, 'reading')}>
                  Start reading
                </button>
                <button type="button" className="btn" onClick={() => onMove(book.id, 'finished')}>
                  Finished it
                </button>
              </>
            )}
          </div>
          {book.url ? (
            <a href={book.url} target="_blank" rel="noreferrer">
              Open in Deepstash
            </a>
          ) : (
            <button type="button" className="remove" onClick={() => onRemove(book.id)}>
              Remove from my shelf
            </button>
          )}
        </div>
      )}
    </div>
  )
}
