import { useState, type ChangeEvent, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { longDay, plural } from '../../shared/format'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { TicksFooter } from '../../shared/TicksFooter'
import { useHold } from '../../shared/useHold'
import { useMedia } from '../../shared/useMedia'
import { usePageSetup } from '../../shared/usePageSetup'
import { City } from './components/City'
import { Guide } from './components/Guide'
import { PadPath } from './components/PadPath'
import { PathCard } from './components/PathCard'
import { PathIcon } from './components/PathIcon'
import {
  countText,
  courseUrl,
  doneIn,
  nextCourse,
  setTick,
  startedPaths,
  sharedCourses,
  subjectCounts,
  SUBJECTS,
  type BrilliantState,
  type Path,
} from './model'
import { brilliantList, emptyState, parseState, readFile, serializeState, STORAGE_KEY, ticksFileOf } from './state'
import './brilliant.css'

const total = brilliantList.courses.size
const { paths } = brilliantList
const shared = sharedCourses(brilliantList)

/** Goes to a part of the page, and the keyboard's place goes with it. */
const goTo = (id: string) => {
  const part = document.getElementById(id)
  part?.scrollIntoView?.({ block: 'start' })
  part?.focus({ preventScroll: true })
}

/** Brilliant Log: made the way Brilliant makes its own pages, with a different look for each part. */
export default function BrilliantLog() {
  const dark = useMedia('(prefers-color-scheme: dark)')
  usePageSetup('Brilliant Log: courses by learning path', dark ? '#141414' : '#f5f3f1')
  const [state, setState] = useStoredState<BrilliantState>(STORAGE_KEY, parseState, serializeState)
  /** The path you picked in "Learning now". Without a pick it's the one that's next. */
  const [picked, setPicked] = useState('')
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const hold = useHold()

  const { watched } = state
  const next = nextCourse(brilliantList, state)
  const started = startedPaths(brilliantList, state)
  const shown = paths.find((p) => p.id === picked) ?? next?.path
  // a button for each path you're on, for the next one, and for the one you're looking at
  const pills = [...new Set([...started, ...(next ? [next.path] : []), ...(shown ? [shown] : [])])]
  const doneHere = shown ? doneIn(shown, watched) : 0
  const counts = subjectCounts(brilliantList, watched)
  const nextIn = (p: Path) => (next?.path === p ? next.course.slug : undefined)
  const subjectClass = (p?: Path) => (p?.subject ?? 'Math').toLowerCase()
  // the row of cards at the top: the paths you're on, then the others
  const row = [...started, ...paths.filter((p) => !started.includes(p))].slice(0, 7)

  const toggle = (e: MouseEvent<HTMLButtonElement>, p: Path) => {
    hold(e.currentTarget)
    setOpened((o) => {
      const n = new Set(o)
      if (!n.delete(p.id)) n.add(p.id)
      return n
    })
  }
  const tick = (e: ChangeEvent<HTMLInputElement>, p: Path, slug: string) => {
    const on = e.target.checked
    hold(e.target)
    setPicked(p.id)
    setState((s) => setTick(s, p.id, slug, on))
  }
  const finishNext = () => {
    const { path, course } = next!
    setPicked('')
    setState((s) => setTick(s, path.id, course.slug, true))
  }
  const show = (p: Path) => {
    flushSync(() => setPicked(p.id))
    goTo('learning')
  }

  return (
    <div className={`bri-page ${subjectClass(next?.path)}`}>
      <header className={`hero ${subjectClass(next?.path)}`}>
        <div className="bar-top">
          <ListsNav current="brilliant-log" />
        </div>
        <h1>Brilliant Log</h1>
        <p className="lead">
          {paths.length} learning paths and {total} courses, from fractions to quantum computing.{' '}
          {watched.size ? `${watched.size} ${watched.size === 1 ? 'is' : 'are'} done.` : 'None done yet.'}
        </p>
        <div className="acts">
          {next && (
            <a className="btn main" href={courseUrl(next.course.slug)} target="_blank" rel="noreferrer">
              {watched.size ? 'Keep learning' : 'Start learning'}
            </a>
          )}
          <button type="button" className="btn" onClick={() => goTo('paths')}>
            See all paths
          </button>
        </div>
        <City paths={paths} watched={watched} next={next} onShow={show} />
        <ul className="tilted">
          {row.map((p) => (
            <li key={p.id} className={subjectClass(p)}>
              <button type="button" onClick={() => show(p)}>
                <span>{p.name}</span>
                <PathIcon id={p.id} />
                <i className="dots" aria-hidden="true">
                  {p.courses.map((c) => (
                    <i key={c.slug} className={watched.has(c.slug) ? 'on' : undefined} />
                  ))}
                </i>
                <small>{countText(p, doneIn(p, watched))}</small>
              </button>
            </li>
          ))}
        </ul>
      </header>

      <main>
        <section className={`band tutor ${subjectClass(next?.path)}`} aria-labelledby="next-title">
          <div className="wrap two">
            {next ? (
              <>
                <div>
                  <h2 id="next-title">Next up: {next.course.name}</h2>
                  <p>
                    Course {next.number} of {next.path.courses.length} in {next.path.name}. When you finish it, tick it
                    here and the next one takes its place.
                  </p>
                  <button type="button" className="more" onClick={() => show(next.path)}>
                    See the whole path
                  </button>
                </div>
                <div className="panel chat">
                  <p className="you">What should I learn now?</p>
                  <div className="says">
                    <Guide />
                    <div>
                      <p>
                        {doneIn(next.path, watched)
                          ? `You did ${doneIn(next.path, watched)} of ${next.path.courses.length} courses in ${next.path.name}.`
                          : `${next.path.name} is a good place to start.`}
                      </p>
                      <p>{next.course.name} is next. Ready?</p>
                    </div>
                  </div>
                  <a className="option" href={courseUrl(next.course.slug)} target="_blank" rel="noreferrer">
                    Open it on Brilliant
                  </a>
                  <button type="button" className="option" onClick={finishNext}>
                    I finished it
                  </button>
                </div>
              </>
            ) : (
              <div className="all-done">
                <Guide happy />
                <h2 id="next-title">All {total} courses are done</h2>
              </div>
            )}
          </div>
        </section>

        {shown && (
          <section
            className={`band learning ${subjectClass(shown)}`}
            id="learning"
            aria-labelledby="now-title"
            tabIndex={-1}
          >
            <div className="wrap">
              <h2 className="big" id="now-title">
                {doneHere === shown.courses.length ? 'Finished' : doneHere ? 'Learning now' : 'Start here'}
              </h2>
              {pills.length > 1 && (
                <div className="pills" role="group" aria-label="Learning path">
                  {pills.map((p) => (
                    <button key={p.id} type="button" aria-pressed={p === shown} onClick={() => setPicked(p.id)}>
                      {p.name}
                    </button>
                  ))}
                </div>
              )}
              <PadPath path={shown} watched={watched} next={nextIn(shown)} onTick={tick} />
            </div>
          </section>
        )}

        <section className="band list" id="paths" aria-labelledby="all-title" tabIndex={-1}>
          <div className="narrow">
            <div className="sec">
              <h2 id="all-title">All learning paths</h2>
              <div className="tabs" role="group" aria-label="Go to a subject">
                {SUBJECTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={s.id.toLowerCase()}
                    onClick={() => goTo(`subject-${s.id}`)}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
            {SUBJECTS.map((s) => (
              <div key={s.id} className="subject" id={`subject-${s.id}`} role="group" aria-label={s.name} tabIndex={-1}>
                {paths
                  .filter((p) => p.subject === s.id)
                  .map((p) => (
                    <PathCard
                      key={p.id}
                      path={p}
                      watched={watched}
                      next={nextIn(p)}
                      open={opened.has(p.id)}
                      onToggle={toggle}
                      onTick={tick}
                    />
                  ))}
              </div>
            ))}
          </div>
        </section>

        <section className="band progress" aria-labelledby="progress-title">
          <div className="wrap two">
            <div className="panel chart">
              {counts.map((c) => (
                <div key={c.id} className={c.id.toLowerCase()}>
                  <div className="col" aria-hidden="true">
                    <i style={{ height: `${(100 * c.done) / c.total}%` }} />
                  </div>
                  <b>{c.name}</b>
                  <span>
                    {c.done} of {c.total}
                  </span>
                </div>
              ))}
            </div>
            <div>
              <h2 id="progress-title">See how far you are in each subject</h2>
              <p>
                A full column means every course in that subject is done. {shared.join(' and ')} belong to more than one
                subject, so they count in each.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="log-footer">
        <div className="wrap">
          <Guide happy={!next} />
          <h2 className="big">
            {next ? `${plural(total - watched.size, 'course')} to go` : 'Nothing left to learn here'}
          </h2>
          <TicksFooter
            listKey={STORAGE_KEY}
            count={watched.size}
            makeFile={() => ticksFileOf(state)}
            readFile={readFile}
            onLoad={(s) => {
              setState(s, { fromFile: true })
              setPicked('')
            }}
            onClear={() => {
              setState(emptyState)
              setPicked('')
            }}
          >
            <p className="made">
              The learning paths and courses are the ones on Brilliant's course page, as of{' '}
              {longDay(brilliantList.checked)}.
            </p>
            <p className="made">
              Made by Peter Mina in December 2026, in the style of Brilliant. Brilliant did not make this page, and the
              little cube is not their character.
            </p>
          </TicksFooter>
        </div>
      </footer>
    </div>
  )
}
