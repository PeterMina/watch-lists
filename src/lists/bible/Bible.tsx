import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { longDay } from '../../shared/format'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { TicksFooter } from '../../shared/TicksFooter'
import { usePageSetup } from '../../shared/usePageSetup'
import { Cross } from './components/Cross'
import { OpenBook } from './components/OpenBook'
import { ShelfRow } from './components/ShelfRow'
import { Seen, WatchLinks } from './components/Watch'
import { BOOKS, bookOf, CHECKED, nextUp, seenIn, TOTAL, type Book } from './model'
import { shelvesFor } from './shelves'
import { emptyState, parseState, readFile, serializeState, STORAGE_KEY, tick, ticksFileOf } from './state'
import { placeText, seenText } from './text'
import { useScreenWidth } from './useScreenWidth'
import './bible.css'
import './cloths.css'

const ENGLISH = { lang: 'en', dir: 'ltr' }
const finished = (watched: ReadonlySet<string>) => BOOKS.filter((b) => seenIn(b, watched) === b.episodes.length).length

/** The Bible with Father Luka Maher, as what the word means: a shelf of books. Each opens to its chapters. */
export default function Bible() {
  usePageSetup('الكتاب المقدس مع أبونا لوقا ماهر', '#1b3f86')
  const [state, setState] = useStoredState(STORAGE_KEY, parseState, serializeState)
  const { watched } = state
  const next = nextUp(state)
  const screen = useScreenWidth()
  const shelves = useMemo(() => shelvesFor(screen), [screen])

  const [open, setOpen] = useState<number | null>(null)
  const shelf = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const theEnd = useRef<HTMLParagraphElement>(null)
  /** The book was just taken from the shelf: go to it, once */
  const goThere = useRef(false)
  useLayoutEffect(() => {
    if (!goThere.current) return
    goThere.current = false
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    heading.current?.focus({ preventScroll: true })
    shelf.current?.scrollIntoView?.({ behavior: still ? 'instant' : 'smooth', block: 'start' })
  }, [open])

  const take = (book: Book) => {
    if (open === book.n) return setOpen(null)
    goThere.current = true
    setOpen(book.n)
  }
  const goTo = (book: Book) => {
    if (open !== book.n) return take(book)
    heading.current?.focus()
  }
  /** From deep inside: back to its place on the shelf */
  const putBack = (book: Book) => {
    flushSync(() => setOpen(null))
    const spine = document.getElementById(`book-${book.n}`)
    spine?.focus({ preventScroll: true })
    spine?.closest('.shelf')?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' })
  }
  const onTick = (book: Book, id: string, from?: HTMLElement) => {
    const top = from?.getBoundingClientRect().top
    const held = document.activeElement
    flushSync(() => setState((s) => tick(s, book, id)))
    // the parts above it grew or shrank: not every browser holds the page still by itself
    const moved = from ? from.getBoundingClientRect().top - top! : 0
    if (moved) window.scrollBy({ top: moved, behavior: 'instant' })
    // it was the button of what's next, and nothing is next: don't lose the keyboard's place
    if (held && !held.isConnected) (heading.current ?? theEnd.current)?.focus({ preventScroll: true })
  }

  return (
    <div className="bible-page" lang="ar" dir="rtl">
      <div className="wrap" {...ENGLISH}>
        <ListsNav current="holy-bible" />
      </div>
      <header>
        <div className="wrap top">
          <div>
            <h1>الكتاب المقدس</h1>
            <p className="by">مع أبونا لوقا ماهر</p>
          </div>
          <div className="up" aria-live="polite">
            {next ? (
              <>
                <p>{watched.size ? 'كمّل من هنا' : 'ابدأ من هنا'}</p>
                <button type="button" className="place" onClick={() => goTo(next.book)}>
                  {placeText(next.book, next.episode)}
                </button>
                <div>
                  <WatchLinks episode={next.episode} />
                  <Seen onTick={() => onTick(next.book, next.episode.id)} />
                </div>
              </>
            ) : (
              <p className="place" ref={theEnd} tabIndex={-1}>
                خلّصت الكتاب المقدس كله
              </p>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        {/* the open book is beside its shelf, not in it: when the screen turns, the shelves change and it stays */}
        {shelves.flatMap((s) => {
          const here = open !== null && s.some((p) => p.books.some((b) => b.n === open))
          return [
            <ShelfRow
              key={s[0].books[0].n}
              shelf={s}
              screen={screen}
              watched={watched}
              openBook={open}
              onOpen={take}
              shelfRef={here ? shelf : null}
            />,
            here && (
              <OpenBook
                key="open"
                book={bookOf(open)}
                watched={watched}
                onTick={onTick}
                onClose={() => putBack(bookOf(open))}
                headingRef={heading}
              />
            ),
          ]
        })}
        <ul className="key">
          <li>
            <i className="ribbon" /> بدأته
          </li>
          <li>
            <Cross /> خلّصته
          </li>
          <li>{seenText(watched.size, TOTAL, finished(watched))}</li>
        </ul>
      </main>
      <footer className="log-footer" {...ENGLISH}>
        <div className="wrap">
          <TicksFooter
            listKey={STORAGE_KEY}
            count={watched.size}
            makeFile={() => ticksFileOf(state)}
            readFile={readFile}
            onLoad={(s) => setState(s, { fromFile: true })}
            onClear={() => setState(emptyState)}
          >
            <p className="made">
              The videos are Father Luka Maher&apos;s, from{' '}
              <a href="https://www.youtube.com/@FrLukaMaher">his YouTube channel</a> and{' '}
              <a href="https://www.youtube.com/@StMarkosChurch">the channel of St. Mark&apos;s Church, Cleopatra</a>, as
              of {longDay(CHECKED)}.
            </p>
            <p className="made">Made by Peter Mina in December 2026. Father Luka did not make this page.</p>
          </TicksFooter>
        </div>
      </footer>
    </div>
  )
}
