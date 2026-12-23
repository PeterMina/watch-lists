import { useCallback, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { usePageSetup } from '../../shared/usePageSetup'
import { GroupCard } from './components/GroupCard'
import { TicksFooter } from './components/TicksFooter'
import {
  doneIn,
  FILTERS,
  getProgress,
  search,
  setTick,
  videoLink,
  type EnglishState,
  type FilterId,
  type Group,
} from './model'
import { englishList, parseState, serializeState, STORAGE_KEY } from './state'
import { nextLines, progressText, resultText } from './text'
import { useKeepPlace } from './useKeepPlace'
import './english.css'

const parse = (raw: unknown) => parseState(raw)
const NONE: ReadonlySet<string> = new Set()

/** English Log: RealLife English's lessons, grouped by the movie or series they use. */
export default function EnglishLog() {
  usePageSetup('English Log: RealLife English lessons by movie and series', '#e4e6e9')
  const [state, setState] = useStoredState<EnglishState>(STORAGE_KEY, parse, serializeState)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterId>('all')
  const [open, setOpen] = useState<ReadonlySet<string>>(NONE)

  const list = useKeepPlace(state)
  const p = useMemo(() => getProgress(englishList, state), [state])
  const result = useMemo(() => search(englishList, filter, query), [filter, query])

  const tick = useCallback((id: string, on: boolean) => setState((s) => setTick(s, id, on)), [setState])
  /** Ticks in the list. Next up above it may change height, so scroll by as much to keep the box in its place. */
  const tickInList = useCallback(
    (id: string, on: boolean) => {
      const top = () => document.getElementById(`lesson-${id}`)?.getBoundingClientRect().top ?? 0
      const before = top()
      flushSync(() => tick(id, on))
      const moved = top() - before
      if (moved) window.scrollBy({ top: moved, behavior: 'instant' })
    },
    [tick],
  )
  const toggle = useCallback(
    (id: string) =>
      setOpen((s) => {
        const next = new Set(s)
        if (!next.delete(id)) next.add(id)
        return next
      }),
    [],
  )

  /** Opens the next lesson's movie in the list, whatever is typed or filtered, and goes to its tick box. */
  const showNext = () => {
    const { group, lesson } = p.next!
    flushSync(() => {
      setQuery('')
      setFilter('all')
      setOpen((s) => new Set(s).add(group.id))
    })
    const box = document.getElementById(`lesson-${lesson.id}`)
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    box?.scrollIntoView?.({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
    box?.focus({ preventScroll: true })
  }

  const card = (g: Group) => (
    <GroupCard
      key={g.id}
      group={g}
      open={open.has(g.id)}
      done={doneIn(g, state.watched)}
      watched={open.has(g.id) ? state.watched : NONE}
      onToggle={toggle}
      onTick={tickInList}
    />
  )
  const many = result.groups.filter((g) => g.lessons.length > 1)
  const single = result.groups.filter((g) => g.lessons.length === 1)

  return (
    <div className="english-page">
      <div className="sheet-stack">
        <div className="sheet">
          <span className="hole h1 brad" aria-hidden="true" />
          <span className="hole h2" aria-hidden="true" />
          <span className="hole h3 brad" aria-hidden="true" />

          <ListsNav current="english-log" />

          <header className="title-page">
            <h1>English Log</h1>
            <p className="by">
              RealLife English lessons,
              <br />
              grouped by movie and series.
            </p>
            <p className="small">
              {englishList.total} lessons from {englishList.groups.length} movies and series. Pick one and watch all its
              lessons.
            </p>
          </header>

          <section className="next-up" aria-labelledby="next-up-title">
            <p className="slug" id="next-up-title">
              Next up
            </p>
            {p.next ? (
              <>
                <h2>{p.next.group.name}</h2>
                {nextLines(p.next).map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <div className="actions">
                  <a className="btn red" href={videoLink(p.next.lesson)} target="_blank" rel="noreferrer">
                    Watch on YouTube
                  </a>
                  <button type="button" className="btn" onClick={() => tick(p.next!.lesson.id, true)}>
                    Watched it
                  </button>
                  <button type="button" className="link" onClick={showNext}>
                    Show in list
                  </button>
                  {p.next.lesson.app && (
                    <a className="link" href={p.next.lesson.app} target="_blank" rel="noreferrer">
                      Practice in the RealLife app
                    </a>
                  )}
                </div>
              </>
            ) : p.done === p.total ? (
              <>
                <h2>All done</h2>
                <p>You've watched every lesson in the list.</p>
              </>
            ) : (
              <>
                <h2>Pick a movie or series</h2>
                <p>
                  {p.finished
                    ? `You finished ${p.finished.name}. Pick what to watch next below.`
                    : 'Tick a lesson below and the page keeps your place.'}
                </p>
              </>
            )}
          </section>
          {p.done > 0 && (
            <p className="progress" id="progress">
              {progressText(p)}
            </p>
          )}

          <main ref={list}>
            <div className="find">
              <input
                type="search"
                aria-label="Find a movie or series"
                placeholder="Find a movie or series"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="kinds" role="group" aria-label="Show">
                {FILTERS.map((f) => (
                  <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                    {f.name}
                  </button>
                ))}
              </div>
            </div>
            <p className="result" role="status">
              {resultText(result, filter, query)}
            </p>

            {result.found === 'all' ? (
              <>
                {many.length > 0 && <h2 className="group">More than one lesson</h2>}
                {many.map(card)}
                {single.length > 0 && <h2 className="group">One lesson</h2>}
                {single.map(card)}
              </>
            ) : (
              result.groups.map(card)
            )}
          </main>

          <TicksFooter state={state} setState={(next) => setState(next)} />
        </div>
      </div>
    </div>
  )
}
