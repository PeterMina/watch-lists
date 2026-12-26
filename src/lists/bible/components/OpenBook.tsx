import type { Ref } from 'react'
import { ar } from '../../../shared/arabic'
import { seenIn, type Book } from '../model'
import { bookText, episodeName, numberText } from '../text'
import { Cross } from './Cross'
import { PlayLinks, Seen, WatchLinks } from './Watch'

interface Props {
  book: Book
  watched: ReadonlySet<string>
  /** `from` is what I clicked, when it should stay under my finger */
  onTick: (book: Book, id: string, from?: HTMLElement) => void
  onClose: () => void
  headingRef: Ref<HTMLHeadingElement>
}

/** The book I took from the shelf. On its first page, where I am; on the other, every chapter with its tick. */
export function OpenBook({ book, watched, onTick, onClose, headingRef }: Props) {
  const seen = seenIn(book, watched)
  const all = book.episodes.length
  const next = book.episodes.find((e) => !watched.has(e.id))

  return (
    <div className="open">
      <div className="page">
        <h2 ref={headingRef} tabIndex={-1}>
          {book.title}
        </h2>
        <p>{bookText(book)}</p>
        <div className="bar" aria-hidden="true">
          <i style={{ width: `${((100 * seen) / all).toFixed(1)}%` }} />
        </div>
        <p>
          شفت {ar(seen)} من {ar(all)}
        </p>
        <div className="next">
          {next ? (
            <>
              <p>اللي عليه الدور</p>
              <h3>{episodeName(book, next)}</h3>
              <WatchLinks episode={next} />
              <Seen onTick={() => onTick(book, next.id)} />
            </>
          ) : (
            <h3>خلّصت السفر ده</h3>
          )}
        </div>
      </div>
      <div className="page">
        <ol className="numbers">
          {book.episodes.map((e) => (
            <li
              key={e.id}
              className={[watched.has(e.id) && 'yes', e === next && 'now', e.videos.length > 1 && 'wide']
                .filter(Boolean)
                .join(' ')}
            >
              <b className={e.chapters[0] && e.chapters.length < 2 ? undefined : 'small'}>{numberText(e)}</b>
              <div>
                <PlayLinks book={book} episode={e} />
                <label className="tick">
                  <input
                    type="checkbox"
                    checked={watched.has(e.id)}
                    onChange={(click) => onTick(book, e.id, click.currentTarget)}
                    aria-label={`شفت ${episodeName(book, e)}`}
                  />
                  <span className="box">
                    <Cross />
                  </span>
                </label>
              </div>
            </li>
          ))}
        </ol>
        <button type="button" className="close" onClick={onClose}>
          اقفل السفر
        </button>
      </div>
    </div>
  )
}
