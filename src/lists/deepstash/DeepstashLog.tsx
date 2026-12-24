import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { longDay, plural } from '../../shared/format'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { TicksFooter } from '../../shared/TicksFooter'
import { usePageSetup } from '../../shared/usePageSetup'
import { bookStyle } from './components/bookStyle'
import { Pile } from './components/Pile'
import { Spine } from './components/Spine'
import { addBook, moveBook, places, removeBook, type Book, type DeepstashState, type Place } from './model'
import {
  bookCount,
  booksFileOf,
  deepstashList,
  emptyState,
  parseState,
  readFile,
  serializeState,
  STORAGE_KEY,
} from './state'
import { addedText, shelfText } from './text'
import './deepstash.css'
import './desk.css'

/** Deepstash Log: my own shelf of books, the one I'm reading, and the ones I finished. */
export default function DeepstashLog() {
  usePageSetup('Deepstash Log: books on my own shelf', '#f6b7c6')
  const [state, setState] = useStoredState<DeepstashState>(STORAGE_KEY, parseState, serializeState)
  /** The book you took down: its card is open */
  const [taken, setTaken] = useState<string | null>(null)
  const [typed, setTyped] = useState('')
  const [note, setNote] = useState('')
  /** Where the keyboard goes once the page is drawn again, and if the page should show it */
  const goTo = useRef<{ id: string; show: boolean } | null>(null)

  const { reading, shelf, finished } = places(deepstashList, state)
  const [front, ...also] = reading

  useLayoutEffect(() => {
    if (!goTo.current) return
    const { id, show } = goTo.current
    goTo.current = null
    const el = document.getElementById(id) ?? document.getElementById('to-read')
    if (show) el?.scrollIntoView?.({ block: 'nearest' })
    el?.focus({ preventScroll: true })
  })

  const toggle = (id: string) => setTaken((t) => (t === id ? null : id))
  /** A book leaves its place: the keyboard goes to the one next to it. */
  const leave = (id: string) => {
    const row = [reading, shelf, finished].find((books) => books.some((b) => b.id === id)) ?? []
    const i = row.findIndex((b) => b.id === id)
    const beside = row === reading ? 'reading-now' : `book-${(row[i + 1] ?? row[i - 1])?.id}`
    goTo.current = { id: beside, show: false }
    setTaken(null)
  }
  const move = (id: string, to: Place) => {
    leave(id)
    // the one you start opens at the top: go and see it
    if (to === 'reading') goTo.current = { id: 'reading-now', show: true }
    setState((s) => moveBook(s, id, to))
  }
  const remove = (id: string) => {
    leave(id)
    setState((s) => removeBook(s, id))
  }

  const add = (e: FormEvent) => {
    e.preventDefault()
    const result = addBook(deepstashList, state, typed)
    setNote(addedText(result, typed))
    if (result.ok) {
      setState(result.state)
      setTyped('')
    } else if (result.reason === 'have') {
      const isReading = state.reading.has(result.id)
      goTo.current = { id: isReading ? 'reading-now' : `book-${result.id}`, show: true }
      setTaken(isReading ? null : result.id)
      setTyped('')
    }
  }

  const spines = (books: Book[], isFinished = false) =>
    books.map((b) => (
      <Spine
        key={b.id}
        book={b}
        finished={isFinished}
        open={taken === b.id}
        onToggle={toggle}
        onMove={move}
        onRemove={remove}
      />
    ))

  return (
    <div className="deep-page">
      <div className="wrap">
        <ListsNav current="deepstash-log" />

        <main>
          <div className="hero">
            <div>
              <h1>Deepstash Log</h1>
              <p>{shelfText(finished.length, reading.length, shelf.length)}</p>
              <Pile books={finished} />
            </div>
            <div>
              {also.length > 0 && (
                <ul className="also">
                  <li>Also reading:</li>
                  {also.map((b) => (
                    <li key={b.id}>
                      <button type="button" onClick={() => move(b.id, 'reading')}>
                        {b.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {front && (
                <div className="stack">
                  <section className="card" id="reading-now" aria-label="Reading now" tabIndex={-1}>
                    <div className="cover" style={bookStyle(front)} aria-hidden="true">
                      {front.name}
                      <small>{front.by}</small>
                    </div>
                    <div>
                      <p className="now">Reading now</p>
                      <h2>{front.name}</h2>
                      {front.by && <p>{front.by}</p>}
                      <div className="acts">
                        {front.url && (
                          <a className="btn main" href={front.url} target="_blank" rel="noreferrer">
                            Open in Deepstash
                          </a>
                        )}
                        <button type="button" className="btn" onClick={() => move(front.id, 'finished')}>
                          Finished it
                        </button>
                        <button type="button" className="btn" onClick={() => move(front.id, 'shelf')}>
                          Put it back
                        </button>
                      </div>
                    </div>
                  </section>
                </div>
              )}
            </div>
          </div>

          <section aria-labelledby="to-read">
            <div className="row-title">
              <h2 id="to-read" tabIndex={-1}>
                To read
              </h2>
              <p>Click a book to take it down.</p>
            </div>
            <div className={`shelf${shelf.length ? '' : ' empty'}`}>
              {shelf.length ? (
                spines(shelf)
              ) : (
                <p className="none">Every book is taken down. Add one of your own below.</p>
              )}
            </div>
          </section>

          <section aria-labelledby="finished">
            <div className="row-title">
              <h2 id="finished">Finished</h2>
              <p>{finished.length > 0 && plural(finished.length, 'book')}</p>
            </div>
            <div className={`shelf done${finished.length ? '' : ' empty'}`}>
              {finished.length ? (
                spines(finished, true)
              ) : (
                <p className="none">Nothing here yet. Books you finish stand on this shelf.</p>
              )}
            </div>
          </section>

          <section className="add" aria-labelledby="add-title">
            <div>
              <h2 id="add-title">Reading something else?</h2>
              <p role="status">{note || 'Type its name and it goes on your shelf.'}</p>
            </div>
            <form onSubmit={add}>
              <input
                aria-label="Name of the book"
                placeholder="Name of the book"
                autoComplete="off"
                maxLength={120}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
              />
              <button className="btn main">Add it</button>
            </form>
          </section>
        </main>

        <footer className="log-footer">
          <TicksFooter
            listKey={STORAGE_KEY}
            word="book"
            count={bookCount(state)}
            makeFile={() => booksFileOf(state)}
            readFile={readFile}
            onLoad={(s) => setState(s, { fromFile: true })}
            clearLabel="Clear my shelf"
            clearQuestion="Clear your shelf? Every book goes back to To read, and the books you added are removed."
            onClear={() => setState(emptyState)}
          >
            <p className="made">
              The {deepstashList.books.length} books are ones that Deepstash has ideas from, as of{' '}
              {longDay(deepstashList.checked)}. The rest are my own.
            </p>
            <p className="made">Made by Peter Mina in December 2026. Deepstash did not make this page.</p>
          </TicksFooter>
        </footer>
      </div>
    </div>
  )
}
