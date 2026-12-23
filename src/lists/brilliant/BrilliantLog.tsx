import { useState, type ChangeEvent, type MouseEvent } from 'react'
import { longDay } from '../../shared/format'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { TicksFooter } from '../../shared/TicksFooter'
import { useHold } from '../../shared/useHold'
import { useMedia } from '../../shared/useMedia'
import { usePageSetup } from '../../shared/usePageSetup'
import { PathCard } from './components/PathCard'
import { Shape } from './components/Shape'
import {
  courseUrl,
  nextCourse,
  sections,
  setTick,
  SUBJECTS,
  type BrilliantState,
  type Path,
  type SubjectId,
} from './model'
import { brilliantList, emptyState, parseState, readFile, serializeState, STORAGE_KEY, ticksFileOf } from './state'
import './brilliant.css'

const total = brilliantList.courses.size

/** Brilliant Log: every learning path as a solid, with one face for each course. */
export default function BrilliantLog() {
  const dark = useMedia('(prefers-color-scheme: dark)')
  usePageSetup('Brilliant Log: courses by learning path', dark ? '#141414' : '#ffffff')
  const [state, setState] = useStoredState<BrilliantState>(STORAGE_KEY, parseState, serializeState)
  const [subject, setSubject] = useState<SubjectId>('Math')
  /** The paths you opened or closed yourself. The rest follow Next up. */
  const [chosen, setChosen] = useState<Record<string, boolean>>({})
  const [fresh, setFresh] = useState('')
  const hold = useHold()

  const { watched } = state
  const next = nextCourse(brilliantList, state)
  const { now, more, finished } = sections(brilliantList, state, subject)
  const started = watched.size > 0
  const isOpen = (p: Path) => chosen[p.id] ?? (started && next?.path === p)

  const toggle = (e: MouseEvent<HTMLButtonElement>, p: Path) => {
    hold(e.currentTarget)
    setChosen((c) => ({ ...c, [p.id]: !isOpen(p) }))
  }
  const tick = (e: ChangeEvent<HTMLInputElement>, p: Path, slug: string) => {
    const on = e.target.checked
    hold(e.target)
    setChosen((c) => ({ ...c, [p.id]: true }))
    setFresh(on ? slug : '')
    setState((s) => setTick(s, p.id, slug, on))
  }
  const finishNext = () => {
    const { path, course } = next!
    setFresh(course.slug)
    setState((s) => setTick(s, path.id, course.slug, true))
  }

  const cards = (paths: Path[]) =>
    paths.map((p) => (
      <PathCard
        key={p.id}
        path={p}
        watched={watched}
        next={next?.path === p ? next.course.slug : undefined}
        fresh={fresh}
        open={isOpen(p)}
        onToggle={toggle}
        onTick={tick}
      />
    ))

  return (
    <div className="bri-page">
      <div className="bar-top">
        <div className="in">
          <ListsNav current="brilliant-log" />
        </div>
      </div>

      <div className="wrap">
        <header className="head">
          <h1>Brilliant Log</h1>
          <p>
            {watched.size} of {total} courses done
          </p>
        </header>

        <main>
          {next ? (
            <section className={`next ${next.path.subject.toLowerCase()}`} aria-labelledby="next-title">
              <Shape
                faces={next.path.courses.map((c) => watched.has(c.slug))}
                subject={next.path.subject}
                pop={next.path.courses.findIndex((c) => c.slug === fresh)}
              />
              <div>
                <p>{started ? 'Next up' : 'Start here, or anywhere'}</p>
                <h2 id="next-title">{next.course.name}</h2>
                <p className="in-path">
                  {next.path.name}, course {next.number} of {next.path.courses.length}
                </p>
                <div className="acts">
                  <a className="btn main" href={courseUrl(next.course.slug)} target="_blank" rel="noreferrer">
                    Open on Brilliant
                  </a>
                  <button type="button" className="btn" onClick={finishNext}>
                    I finished it
                  </button>
                </div>
              </div>
            </section>
          ) : (
            <section className="next math" aria-labelledby="next-title">
              <Shape faces={Array(8).fill(true)} subject="Math" />
              <h2 id="next-title">All {total} courses are done</h2>
            </section>
          )}

          {now.length > 0 && (
            <section aria-labelledby="now-title">
              <div className="sec">
                <h2 id="now-title">Learning now</h2>
              </div>
              {cards(now)}
            </section>
          )}

          <section aria-labelledby="more-title">
            <div className="sec">
              <h2 id="more-title">{started ? 'More learning paths' : 'All learning paths'}</h2>
              <div className="tabs" role="group" aria-label="Subject">
                {SUBJECTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={s.id.toLowerCase()}
                    aria-pressed={s.id === subject}
                    onClick={() => setSubject(s.id)}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
            {more.length ? cards(more) : <p className="none">You already started every path here.</p>}
          </section>

          {finished.length > 0 && (
            <section aria-labelledby="finished-title">
              <div className="sec">
                <h2 id="finished-title">Finished</h2>
              </div>
              {cards(finished)}
            </section>
          )}
        </main>

        <footer className="log-footer">
          <TicksFooter
            listKey={STORAGE_KEY}
            count={watched.size}
            makeFile={() => ticksFileOf(state)}
            readFile={readFile}
            onLoad={setState}
            onClear={() => {
              setState(emptyState)
              setChosen({})
            }}
          >
            <p className="made">
              The learning paths and courses are the ones on Brilliant's course page, as of{' '}
              {longDay(brilliantList.checked)}. A course that's in two paths counts once.
            </p>
            <p className="made">
              Made by Peter Mina in December 2026, in the style of Brilliant. Brilliant did not make this page.
            </p>
          </TicksFooter>
        </footer>
      </div>
    </div>
  )
}
