import { useCallback, useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { usePageSetup } from '../../shared/usePageSetup'
import { ArcCard } from './components/ArcCard'
import { Controls } from './components/Controls'
import { Chart } from './components/Chart'
import { Compass } from './components/icons'
import { Notes } from './components/Notes'
import { isOptional, onePaceList as list, type Arc } from './model'
import { getProgress, needleAngle, nextUpText, progressRest } from './progress'
import { STORAGE_KEY, parseState, serializeState } from './state'
import ship from './photos/ship.webp'
import './one-pace.css'

/** The item a link points at (#orange-town-03), if it's on the main path. */
function linkedItem() {
  const id = decodeURIComponent(window.location.hash.slice(1))
  const it = Object.hasOwn(list.byId, id) ? list.byId[id] : undefined
  return it && !isOptional(it.arc) ? it : null
}

const parseOnePace = (raw: unknown) => parseState(raw)

export default function OnePaceLog() {
  usePageSetup('One Pace Log: my One Piece list', '#d7eae5')
  const [state, setState] = useStoredState(STORAGE_KEY, parseOnePace, serializeState)
  const { watched } = state
  const p = useMemo(() => getProgress(list, watched), [watched])
  const next = nextUpText(p.next)

  // The card you're in (or the one in the link) starts open; the others start closed.
  const [linked] = useState(linkedItem)
  const [startItem] = useState(() => linked ?? p.next)
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(startItem ? [startItem.arc.slug] : []))

  useEffect(() => {
    // jump straight there on load: no smooth scroll
    if (linked) document.getElementById(linked.id)?.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [linked])

  const setArcOpen = useCallback((slug: string, isOpen: boolean) => {
    setOpen((o) => {
      if (o.has(slug) === isOpen) return o
      const copy = new Set(o)
      if (isOpen) copy.add(slug)
      else copy.delete(slug)
      return copy
    })
  }, [])

  /** Opens a card, then scrolls to it (or to one row in it). */
  const openArc = (a: Arc, rowId?: string) => {
    flushSync(() => setArcOpen(a.slug, true))
    document.getElementById(rowId ?? `arc-${a.slug}`)?.scrollIntoView({ block: rowId ? 'center' : 'start' })
  }

  const toggleTick = useCallback(
    (id: string) =>
      setState((s) => {
        const w = new Set(s.watched)
        if (w.has(id)) w.delete(id)
        else w.add(id)
        return { ...s, watched: w }
      }),
    [setState],
  )

  const pageClass = ['op-page', state.showFiller ? '' : 'hide-filler', state.showFilms ? '' : 'hide-films']
    .filter(Boolean)
    .join(' ')

  return (
    <div className={pageClass}>
      <div className="art" aria-hidden="true">
        <div className="sky" />
        <img src={ship} alt="" fetchPriority="high" />
      </div>
      <div className="wrap">
        <ListsNav current="one-pace-log" />
        <header className="hero">
          <div>
            <h1>
              One Pace <span>Log</span>
            </h1>
            <p className="lede">
              My list for One Pace: every part in order. Tick what you've watched, and the needle points you to the next
              one.
            </p>
            <p className="progress-line" data-testid="progress">
              <b>
                {p.watchedCount} of {list.items.length}
              </b>
              {progressRest(list, p)}
            </p>
            <div className="route-bar" aria-hidden="true">
              <i style={{ width: `${((100 * p.watchedCount) / list.items.length).toFixed(2)}%` }} />
            </div>
          </div>
          <section className="pose" aria-labelledby="next-label">
            <Compass angle={needleAngle(list, p)} />
            <div>
              <p className="next-label" id="next-label">
                Next up
              </p>
              <p className="next-arc">{next.arc}</p>
              <p className="next-title">{next.title}</p>
              <p className="next-meta">{next.meta}</p>
              <div className="btn-row">
                <button
                  className="btn"
                  type="button"
                  disabled={!p.next}
                  onClick={() => p.next && toggleTick(p.next.id)}
                >
                  Watched it
                </button>
                <button className="btn ghost" type="button" onClick={() => p.next && openArc(p.next.arc, p.next.id)}>
                  Show in list
                </button>
              </div>
            </div>
          </section>
        </header>

        <Chart
          list={list}
          arcs={list.arcs.filter((a) => (state.showFiller || !a.filler) && (state.showFilms || !a.movies))}
          watched={watched}
          progress={p}
          onOpenArc={(a) => openArc(a)}
        />
        <Controls list={list} state={state} setState={setState} startItem={startItem} />

        <main id="arcs">
          {list.arcs.map((a) => (
            <ArcCard
              key={a.slug}
              arc={a}
              watched={watched}
              progress={p}
              switches={state}
              open={open.has(a.slug)}
              onOpenChange={setArcOpen}
              onTick={toggleTick}
            />
          ))}
        </main>

        <Notes parts={list.items.filter((x) => x.kind === 'part').length} arcs={list.storyArcCount} />
        <footer>
          Made by Peter Mina in December 2026. Photo by{' '}
          <a href="https://unsplash.com/photos/a-tall-ship-sails-on-the-ocean-at-sunset-NJCEGWjzA38">Rafael Garcin</a>{' '}
          on Unsplash.
        </footer>
      </div>
    </div>
  )
}
