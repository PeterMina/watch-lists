import type { CSSProperties, Ref } from 'react'
import { ar } from '../../../shared/arabic'
import { seenIn, type Book } from '../model'
import { spineHeight, spineWidth, type Shelf } from '../shelves'
import { Cross } from './Cross'

const vars = (v: Record<string, string>) => v as CSSProperties

interface SpineProps {
  book: Book
  screen: number
  watched: ReadonlySet<string>
  open: boolean
  onOpen: (book: Book) => void
}

/** A book on the shelf: a ribbon and gold on its edge when I started it, a cross when I finished it. */
function Spine({ book, screen, watched, open, onOpen }: SpineProps) {
  const size = { '--w': `${spineWidth(book, screen).toFixed(1)}px`, '--h': `${spineHeight(book, screen)}px` }
  const all = book.episodes.length
  const seen = seenIn(book, watched)
  const look = seen === all ? 'done' : seen ? 'some' : ''
  return (
    <button
      type="button"
      id={`book-${book.n}`}
      className={['book', book.group.cloth, look, open && 'on'].filter(Boolean).join(' ')}
      style={vars({ ...size, '--p': `${((100 * seen) / all).toFixed(1)}%` })}
      aria-expanded={open}
      aria-label={`${book.title}، ${seen === all ? 'خلّصته' : `شفت ${ar(seen)} من ${ar(all)}`}`}
      onClick={() => onOpen(book)}
    >
      <span>{book.name}</span>
      {look === 'some' && (
        <>
          <i className="ribbon" />
          <i className="gauge" />
        </>
      )}
      {look === 'done' && <Cross />}
    </button>
  )
}

interface Props {
  shelf: Shelf
  screen: number
  watched: ReadonlySet<string>
  openBook: number | null
  onOpen: (book: Book) => void
  shelfRef: Ref<HTMLElement>
}

/** One shelf: its books, and the plank with the names of their groups. */
export function ShelfRow({ shelf, screen, watched, openBook, onOpen, shelfRef }: Props) {
  return (
    <section className="shelf" ref={shelfRef} aria-label={shelf.map((p) => p.group.name).join('، ')}>
      <div className="row">
        {shelf.map(({ group, books }) => (
          <div
            key={group.name}
            className="part"
            style={vars({ '--grow': books.reduce((sum, b) => sum + spineWidth(b, screen), 0).toFixed(1) })}
          >
            <div className="books">
              {books.map((b) => (
                <Spine key={b.n} book={b} screen={screen} watched={watched} open={openBook === b.n} onOpen={onOpen} />
              ))}
            </div>
            <span className="plank">{group.name}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
