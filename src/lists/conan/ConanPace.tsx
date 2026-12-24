import { useCallback, useEffect, useMemo, type CSSProperties } from 'react'
import { Fold } from '../../shared/Fold'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { useFolds } from '../../shared/useFolds'
import { usePageSetup } from '../../shared/usePageSetup'
import { Board } from './components/Board'
import { MoreSections } from './components/MoreSections'
import { CaseRow, EntryRow } from './components/Rows'
import { TagControls } from './components/TagControls'
import { TicksFooter } from './components/TicksFooter'
import { arcRows, conanList as list, KIND_TAGS, TAG_ORDER, type TagId } from './model'
import { caseShown, entryShown, getProgress, progressSub, progressText, whereText } from './progress'
import { parseState, serializeState, STORAGE_KEY } from './state'
import { gridEntries } from './text'
import tokyoTower from './photos/tokyo-tower.webp'
import './conan.css'

const parseConan = (raw: unknown) => parseState(raw)
const classes = (...names: (string | false)[]) => names.filter(Boolean).join(' ') || undefined
const GRID = gridEntries(list)
const ARC_IDS = list.arcs.map((_, i) => `arc-${i + 1}`)

export default function ConanPace() {
  usePageSetup('Conan Pace: the main story of Detective Conan', '#eef2f6')
  const [state, setState] = useStoredState(STORAGE_KEY, parseConan, serializeState)
  const p = useMemo(() => getProgress(list, state), [state])
  const where = whereText(list, p)
  const folds = useFolds(ARC_IDS, ARC_IDS[p.current] ?? null)

  useEffect(() => {
    // a link to one arc (#arc-3): jump straight there on load, no smooth scroll
    const m = /^#arc-\d+$/.exec(window.location.hash)
    if (m) document.getElementById(m[0].slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [])

  const onTick = useCallback(
    (key: string) =>
      setState((s) => {
        const w = new Set(s.watched)
        if (w.has(key)) w.delete(key)
        else w.add(key)
        return { ...s, watched: w }
      }),
    [setState],
  )

  const onTag = (t: TagId) =>
    setState((s) => {
      const add = (tags: readonly TagId[]) => TAG_ORDER.filter((x) => tags.includes(x) || x === t)
      // tapping a kind while "No movies" is on brings movies back, with that kind on
      if (KIND_TAGS.includes(t) && s.movies === 'none') return { ...s, movies: 'story', tags: add(s.tags) }
      return { ...s, tags: s.tags.includes(t) ? s.tags.filter((x) => x !== t) : add(s.tags) }
    })

  const ticks = (keys: string[]) => keys.map((k) => (state.watched.has(k) ? '1' : '0')).join('')

  return (
    <div className="conan-page" onClick={folds.onClick}>
      <div className="art" aria-hidden="true">
        <img src={tokyoTower} alt="" fetchPriority="high" />
      </div>
      <div className="wrap">
        <ListsNav current="conan-pace" />
        <header className="hero">
          <div>
            <h1>
              Conan{' '}
              <span className="nw">
                Pace
                <span className="tie" aria-hidden="true" />
              </span>
            </h1>
            <p className="lede">The Black Organization story of Detective Conan, in order, without the filler.</p>
            <p className="small">
              Over 1,200 episodes have aired and almost half are filler. This list keeps the manga cases that move the
              main story, plus Kaitou Kid, Heiji and Kazuha, Sato and Takagi and the cases fans love most, with the
              movies placed where they came out. Tick each episode as you watch it; your progress stays saved in this
              browser.
            </p>
          </div>
          <Board list={list} p={p}>
            <div className="paper report">
              <div
                className="capsule"
                role="progressbar"
                aria-label="Watched so far"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={p.percent}
              >
                <div className="fill" id="fill" style={{ width: `${p.percent}%` }} />
                <div className="print">APTX 4869</div>
              </div>
              <p className="progress-text" id="progress-text">
                {progressText(p)}
              </p>
              <p className="progress-sub" id="progress-sub">
                {progressSub(p)}
              </p>
            </div>
            {p.next && (
              <div className="paper file" id="next-up">
                <b className="tab">Next up</b>
                <p className="file-ep">{p.next.label}</p>
                <p className="file-case">{p.next.title}</p>
                <p className="file-go">
                  <a href={`#arc-${p.current + 1}`}>{`Go to arc ${p.current + 1}: ${list.arcs[p.current].title}`}</a>
                </p>
              </div>
            )}
          </Board>
        </header>
      </div>

      <TagControls
        settings={state}
        onTag={onTag}
        onNoMovies={() => setState((s) => ({ ...s, movies: s.movies === 'none' ? 'story' : 'none' }))}
        onAllOn={() => setState((s) => ({ ...s, tags: TAG_ORDER, movies: 'story' }))}
      />

      <div className="trackbar">
        <div className="wrap">
          <ol
            className="track"
            id="track"
            aria-label="Arcs, in order"
            style={{ '--reach': String(p.reach) } as CSSProperties}
          >
            {list.arcs.map((a, i) => {
              const s = p.arcs[i]
              const title = `Arc ${i + 1}: ${a.title}. Watched ${s.doneEps} of ${s.eps} episodes`
              return (
                <li key={i} hidden={s.hidden} className={classes(s.done && 'done', s.current && 'current')}>
                  <a
                    href={`#arc-${i + 1}`}
                    title={title}
                    aria-label={title}
                    aria-current={s.current ? 'step' : undefined}
                  >
                    {i + 1}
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

      <div className="wrap">
        <div className="legend" aria-hidden="true">
          <span>
            <i className="mark main" />
            Main story
          </span>
          <span>
            <i className="mark extra" />
            Small moment
          </span>
          <span>
            <i className="mark side" />
            Side story, movie bonus episode or Police Academy
          </span>
          <span>
            <i className="mark fav" />
            Fan favorite
          </span>
          <span>
            <i className="mark movie" />
            Movie or extra: OVA, special, recap, crossover, Magic Kaito, live action or spin-off series
          </span>
        </div>
      </div>

      <div className="wrap">
        <p className="empty" id="empty" hidden={p.arcs.some((a) => a.eps + a.nf > 0)}>
          Every tag is off, so nothing shows. Turn a tag on at the top.
        </p>
      </div>
      <main className="wrap" id="arcs">
        {list.arcs.map((arc, i) => {
          const s = p.arcs[i]
          return (
            <section
              key={i}
              className={classes('arc', s.done && 'done', s.current && 'current')}
              id={ARC_IDS[i]}
              hidden={s.hidden}
            >
              <Fold
                id={ARC_IDS[i]}
                open={folds.open.has(ARC_IDS[i])}
                onOpen={folds.onOpen}
                name={`arc ${i + 1}`}
                head={
                  <>
                    <div className="arc-num" aria-hidden="true">
                      {i + 1}
                    </div>
                    <div>
                      <p className="here" hidden={!s.current}>
                        You are here
                      </p>
                      <h2>{arc.title}</h2>
                      <p className="meta" data-meta="">
                        {s.meta}
                      </p>
                    </div>
                  </>
                }
              >
                <p className="blurb">{arc.blurb}</p>
                <div data-cases="">
                  {arcRows(list, i).map((r) =>
                    r.kind === 'case' ? (
                      <CaseRow
                        key={`c${r.caseIndex}`}
                        list={list}
                        c={r.c}
                        shown={caseShown(state, r.c)}
                        ticks={ticks(r.c.eps.map(String))}
                        onTick={onTick}
                      />
                    ) : (
                      <EntryRow
                        key={r.entry.items[0].key}
                        list={list}
                        entry={r.entry}
                        shown={entryShown(state, r.entry)}
                        ticks={ticks(r.entry.items.map((f) => f.key))}
                        onTick={onTick}
                      />
                    ),
                  )}
                </div>
              </Fold>
            </section>
          )
        })}
      </main>

      <MoreSections
        films={GRID.map((g) => (
          <div key={g.key} className="film story">
            <h3>{g.title}</h3>
            <p>{g.when}</p>
            <p>
              In the list: <a href={`#arc-${g.arc + 1}`}>{g.arcText}</a>
              {g.after}
            </p>
          </div>
        ))}
      />

      <TicksFooter list={list} state={state} setState={setState} />
    </div>
  )
}
