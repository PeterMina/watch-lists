import { Fragment, useCallback, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { usePageSetup } from '../../shared/usePageSetup'
import { KeepPlace } from './components/KeepPlace'
import { LessonPanel } from './components/LessonPanel'
import { MovieCard } from './components/MovieCard'
import { Sign } from './components/Sign'
import { TicksFooter } from './components/TicksFooter'
import {
  doneIn,
  FILTERS,
  getProgress,
  nextIn,
  search,
  setTick,
  shelves,
  type EnglishState,
  type FilterId,
  type Group,
  type Open,
  type ShelfId,
} from './model'
import { englishList, parseState, serializeState, STORAGE_KEY } from './state'
import { progressText, resultText } from './text'
import './english.css'

const parse = (raw: unknown) => parseState(raw)

const TABS = [
  { id: 'watch', name: 'To watch' },
  { id: 'done', name: 'Watched' },
] as const
type TabId = (typeof TABS)[number]['id']

/** English Log: RealLife English's lessons, by the movie or series they use, as a cinema. */
export default function EnglishLog() {
  usePageSetup('English Log: RealLife English lessons by movie and series', '#1e0f17')
  const [state, setState] = useStoredState<EnglishState>(STORAGE_KEY, parse, serializeState)
  const [tab, setTab] = useState<TabId>('watch')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterId>('all')
  const [open, setOpen] = useState<Open | null>(null)
  /** What was just clicked: KeepPlace holds it still while the movies move around it. */
  const pin = useRef('')

  const { watched } = state
  const p = useMemo(() => getProgress(englishList, state), [state])
  const result = useMemo(() => search(englishList, filter, query), [filter, query])
  const searching = result.found !== 'all'
  // a search shows every movie it finds, so one opened there is still on its own shelf as well
  const shelf = shelves(englishList, state, searching && open?.shelf === 'list' ? null : open)
  const fresh = new Set(shelf.fresh)
  const shown = searching ? result : { ...result, groups: result.groups.filter((g) => fresh.has(g)) }

  const tick = (id: string, on: boolean) => {
    const next = setTick(state, id, on)
    const { group } = englishList.byId[id]
    pin.current = `lesson-${id}`
    setState((s) => setTick(s, id, on))
    const started = doneIn(group, next.watched) > 0 && nextIn(group, next.watched)
    if (started && open?.shelf === 'list' && !searching) setOpen({ id: group.id, shelf: 'now' })
  }
  const toggle = useCallback((on: ShelfId, id: string) => {
    pin.current = `card-${on}-${id}`
    setOpen((o) => (o?.id === id && o.shelf === on ? null : { id, shelf: on }))
  }, [])

  const goTo = (id: TabId) => {
    setTab(id)
    setOpen(null)
  }
  const onTabKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const other = TABS.find((t) => t.id !== tab)!.id
    goTo(other)
    document.getElementById(`tab-${other}`)?.focus()
  }
  /** What's in the list below the search changes, so a movie open there closes. */
  const closeInList = () => setOpen((o) => (o?.shelf === 'list' ? null : o))

  /** Opens the next lesson's movie in Watching now and goes to its tick box. */
  const showNext = () => {
    const { group, lesson } = p.next!
    flushSync(() => {
      setTab('watch')
      setOpen({ id: group.id, shelf: 'now' })
    })
    const box = document.getElementById(`lesson-${lesson.id}`)
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    box?.scrollIntoView?.({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
    box?.focus({ preventScroll: true })
  }

  const cards = (groups: Group[], on: ShelfId) =>
    groups.map((g) => {
      const isOpen = open?.id === g.id && open.shelf === on
      return (
        <Fragment key={g.id}>
          <MovieCard
            group={g}
            shelf={on}
            open={isOpen}
            done={doneIn(g, watched)}
            watched={on === 'now' ? watched : undefined}
            onToggle={toggle}
          />
          {isOpen && <LessonPanel group={g} shelf={on} watched={watched} onTick={tick} onClose={toggle} />}
        </Fragment>
      )
    })

  const count: Record<TabId, number> = {
    watch: englishList.groups.length - p.finishedCount,
    done: p.finishedCount,
  }

  return (
    <div className="english-page">
      <div className="wrap">
        <ListsNav current="english-log" />
        <Sign p={p} onWatched={(l) => setState((s) => setTick(s, l.id, true))} onShow={showNext} />

        <div className="tabs">
          <div role="tablist" aria-label="Movies and series" onKeyDown={onTabKey}>
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="shelves"
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => goTo(t.id)}
              >
                {t.name} <span>{count[t.id]}</span>
              </button>
            ))}
          </div>
          <p id="progress">{progressText(p)}</p>
        </div>

        <KeepPlace ticks={state} pin={pin}>
          <div role="tabpanel" id="shelves" aria-labelledby={`tab-${tab}`}>
            {tab === 'watch' ? (
              <>
                {shelf.now.length > 0 && (
                  <section id="now" aria-labelledby="now-title">
                    <h2 id="now-title">Watching now</h2>
                    <div className="grid now">{cards(shelf.now, 'now')}</div>
                  </section>
                )}
                <section className="pick" aria-labelledby="pick-title">
                  <h2 id="pick-title">{searching ? 'Found' : p.done ? 'Pick something new' : 'Movies and series'}</h2>
                  <div className="find">
                    <input
                      type="search"
                      aria-label="Find a movie or series"
                      placeholder="Find a movie or series"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value)
                        closeInList()
                      }}
                    />
                    <div className="kinds" role="group" aria-label="Show">
                      {FILTERS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          aria-pressed={filter === f.id}
                          onClick={() => {
                            setFilter(f.id)
                            closeInList()
                          }}
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="result" role="status">
                    {resultText(shown, filter, query)}
                  </p>
                  <div className="grid">{cards(shown.groups, 'list')}</div>
                </section>
              </>
            ) : (
              <section aria-labelledby="done-title">
                <h2 id="done-title">Your ticket stubs</h2>
                <p className="result">Finish every lesson of a movie or series and its ticket is kept here.</p>
                {shelf.finished.length ? (
                  <div className="tickets">{cards(shelf.finished, 'done')}</div>
                ) : (
                  <p className="empty">No tickets yet.</p>
                )}
              </section>
            )}
          </div>
        </KeepPlace>

        <TicksFooter state={state} setState={(next) => setState(next)} />
      </div>
    </div>
  )
}
