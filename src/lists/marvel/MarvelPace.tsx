import { useCallback, useEffect, useMemo } from 'react'
import { Fold } from '../../shared/Fold'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { useFolds } from '../../shared/useFolds'
import { usePageSetup } from '../../shared/usePageSetup'
import { Gems } from './components/Gems'
import { Row } from './components/Row'
import { Switches } from './components/Switches'
import { TicksFooter } from './components/TicksFooter'
import { SWITCH_ORDER, type SwitchId } from './model'
import { getProgress, progressSub, progressText, shown, whereText } from './progress'
import { marvelList as list, parseState, serializeState, STORAGE_KEY } from './state'
import { longDay } from '../../shared/format'
import './marvel.css'

const parseMarvel = (raw: unknown) => parseState(raw)
const classes = (...names: (string | false)[]) => names.filter(Boolean).join(' ') || undefined

/** The title printed three times, a little out of line, like old comic printing. */
function PrintedTitle() {
  const lines = (
    <>
      <span>Marvel</span>
      <span>Pace</span>
    </>
  )
  return (
    <h1 className="title" aria-label="Marvel Pace">
      <span className="plate c" aria-hidden="true">
        {lines}
      </span>
      <span className="plate m" aria-hidden="true">
        {lines}
      </span>
      <span className="k" aria-hidden="true">
        {lines}
      </span>
    </h1>
  )
}

export default function MarvelPace() {
  usePageSetup('Marvel Pace: the Marvel movies and shows, in order', '#fbfbf8')
  const [state, setState] = useStoredState(STORAGE_KEY, parseMarvel, serializeState)
  const p = useMemo(() => getProgress(list, state), [state])
  const where = whereText(p)
  const currentSection = p.current >= 0 ? p.sections[p.current] : null
  const folds = useFolds(
    p.sections.map((s) => s.id),
    currentSection?.id ?? null,
  )

  useEffect(() => {
    // a link to one section (#phase-3): jump straight there on load, no smooth scroll. Jump again once
    // the fonts are in, because the big title font changes the height of everything above it.
    const m = /^#(phase-\d+|part-\d+|before)$/.exec(window.location.hash)
    if (!m) return
    const go = () => document.getElementById(m[1])?.scrollIntoView({ block: 'start', behavior: 'instant' })
    go()
    void document.fonts?.ready.then(go)
  }, [])

  const onTick = useCallback(
    (id: string) =>
      setState((s) => {
        const w = new Set(s.watched)
        if (w.has(id)) w.delete(id)
        else w.add(id)
        return { ...s, watched: w }
      }),
    [setState],
  )
  const onSwitch = (id: SwitchId) =>
    setState((s) => ({
      ...s,
      switches: s.switches.includes(id)
        ? s.switches.filter((x) => x !== id)
        : SWITCH_ORDER.filter((x) => s.switches.includes(x) || x === id),
    }))

  return (
    <div className="marvel-page" onClick={folds.onClick}>
      <div className="wrap">
        <ListsNav current="marvel-pace" />
        <header className="hero">
          <div className="art" aria-hidden="true">
            <i className="p1" />
            <i className="p2" />
            <i className="p3" />
          </div>
          <div>
            <PrintedTitle />
            <p className="lede">Every Marvel Studios movie and show, in order.</p>
            <p className="small">
              Tick each one when you've watched it, and the page keeps your place. Switches add the animated shows, the
              short films, the Marvel TV and Netflix shows, the Fox X-Men movies and Sony's Spider-Man movies. Your
              ticks are saved in this browser.
            </p>
          </div>
          <div aria-live="polite">
            <p className="count" id="progress-text">
              {progressText(p)}
            </p>
            <p className="sub" id="progress-sub">
              {progressSub(p)}
            </p>
            <div className="caption" id="next-up" hidden={!p.next}>
              {p.next && currentSection && (
                <>
                  {'Next up: '}
                  <b>{p.next.name}</b>
                  {`, ${p.next.released.slice(0, 4)}. `}
                  <a href={`#${currentSection.id}`}>{`Go to ${currentSection.title}`}</a>
                </>
              )}
            </div>
          </div>
        </header>
        <Gems p={p} state={state} />
      </div>

      <div className="wrap">
        <Switches
          state={state}
          onOrder={(order) => setState((s) => ({ ...s, order }))}
          onSwitch={onSwitch}
          onAllOn={() => setState((s) => ({ ...s, switches: [...SWITCH_ORDER] }))}
        />
      </div>

      <div className="track">
        <div className="wrap">
          <ol id="track" aria-label={state.order === 'release' ? 'Phases, in order' : 'Parts of the story, in order'}>
            {p.sections.map((sec, i) => {
              const st = p.stats[i]
              const label = `${sec.title}. Watched ${st.doneCount} of ${st.count}`
              return (
                <li key={sec.id} hidden={st.hidden} className={classes(st.done && 'done', st.current && 'current')}>
                  <a
                    href={`#${sec.id}`}
                    title={label}
                    aria-label={label}
                    aria-current={st.current ? 'step' : undefined}
                  >
                    {sec.stop}
                  </a>
                </li>
              )
            })}
          </ol>
          <p className="where" id="where" aria-live="polite">
            {where.before}
            {where.bold !== undefined && <b>{where.bold}</b>}
            {where.after}
          </p>
        </div>
      </div>

      <main className="wrap" id="sections">
        <p className="empty" hidden={p.stats.some((s) => !s.hidden)}>
          Every switch is off, so nothing shows. Turn one on above.
        </p>
        {p.sections.map((sec, i) => {
          const st = p.stats[i]
          return (
            <section
              key={sec.id}
              className={classes('section', st.done && 'done', st.current && 'current')}
              id={sec.id}
              hidden={st.hidden}
            >
              <Fold
                id={sec.id}
                open={folds.open.has(sec.id)}
                onOpen={folds.onOpen}
                name={sec.title}
                head={
                  <>
                    <div className={classes('big-num', sec.stop.length > 2 && 'word')} aria-hidden="true">
                      {sec.stop}
                    </div>
                    <div>
                      <p className="here" hidden={!st.current}>
                        You are here
                      </p>
                      <h2>{sec.title}</h2>
                      <p className="meta" data-meta="">
                        {st.meta}
                      </p>
                    </div>
                  </>
                }
              >
                {sec.sub && <p className="saga">{sec.sub}</p>}
                <p className="blurb">{sec.blurb}</p>
                <ol className="rows">
                  {sec.items.map((t) => (
                    <Row
                      key={t.id}
                      t={t}
                      shown={shown(state, t)}
                      watched={state.watched.has(t.id)}
                      next={p.next?.id === t.id}
                      onTick={onTick}
                    />
                  ))}
                </ol>
              </Fold>
            </section>
          )
        })}
      </main>

      <aside className="wrap sources">
        <h2>Where the facts come from</h2>
        <p>
          Dates, running times and episode counts come from Wikipedia's lists of Marvel movies and shows, and each
          title's own page, read on 23 December 2026. The running times of five short films come from TMDB. Story order
          is Marvel's own timeline: <a href={list.timeline.url}>{list.timeline.title}</a>, on Marvel.com,{' '}
          {longDay(list.timeline.date)}. "On Disney+" means it streams on Disney+ in the US, as Marvel's timeline
          article or the title's Disney+ page said; it can change, and it can differ where you live.
        </p>
      </aside>

      <TicksFooter list={list} state={state} setState={setState} />
    </div>
  )
}
