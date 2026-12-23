import { useMemo, useState, type ChangeEvent } from 'react'
import { flushSync } from 'react-dom'
import { longDay } from '../../shared/format'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { TicksFooter } from '../../shared/TicksFooter'
import { useHold } from '../../shared/useHold'
import { useMedia } from '../../shared/useMedia'
import { usePageSetup } from '../../shared/usePageSetup'
import { Gem } from './components/Gem'
import { StepCard } from './components/StepCard'
import { countText, doneIn, nextItem, nextLine, setTick, shortKind, type Step } from './model'
import {
  bootdevPath,
  emptyState,
  parseState,
  readFile,
  serializeState,
  STORAGE_KEY,
  ticksFileOf,
  type BootdevState,
} from './state'
import './bootdev.css'

const { steps, total, checked } = bootdevPath
const courses = steps.filter((s) => s.kind === 'Course').length

/** Boot.dev Log: the Backend path with Python and Go, one gem for each course and project. */
export default function BootdevLog() {
  usePageSetup('Boot.dev Log: the Backend path with Python and Go', '#202330')
  const [state, setState] = useStoredState<BootdevState>(STORAGE_KEY, parseState, serializeState)
  const folds = useMedia('(max-width: 760px)')
  /** On a phone only the card you're at is open. These are the ones you opened or closed yourself. */
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set())
  const hold = useHold()

  const { watched } = state
  const next = useMemo(() => nextItem(bootdevPath, watched), [watched])
  const here = next?.step.id
  const isOpen = (id: string) => flipped.has(id) !== (id === here)

  const toggle = (id: string) =>
    setFlipped((f) => {
      const n = new Set(f)
      if (!n.delete(id)) n.add(id)
      return n
    })

  const tick = (e: ChangeEvent<HTMLInputElement>, id: string) => {
    hold(e.target)
    const after = setTick(watched, id, e.target.checked)
    const { step } = bootdevPath.byId[id]
    const now = nextItem(bootdevPath, after)?.step.id
    // you moved on to another stop: its card opens too, and the one you're ticking in stays open
    if (now !== here) setFlipped(new Set(step.id === now ? [] : [step.id]))
    setState((s) => ({ watched: setTick(s.watched, id, e.target.checked) }))
  }

  const finishNext = () => {
    const { id } = next!.item
    setFlipped(new Set())
    setState((s) => ({ watched: setTick(s.watched, id, true) }))
  }

  /** A gem on the beam goes to its card, and opens it. */
  const goTo = (step: Step) => {
    if (!isOpen(step.id)) flushSync(() => toggle(step.id))
    const card = document.getElementById(`step-${step.id}`)
    card?.scrollIntoView?.({ block: 'start' })
    card?.focus({ preventScroll: true })
  }

  return (
    <div className="boot-page">
      <div className="bar-top">
        <div className="wrap">
          <ListsNav current="bootdev-log" />
        </div>
      </div>

      <header className="hero">
        <div className="wrap">
          <h1>
            <span className="swash">Boot.dev Log</span>
          </h1>
          <p className="lead">The Backend path with Python and Go, from the first line of Python to finding a job.</p>
          <section className="next" aria-labelledby="next-title">
            {next ? (
              <>
                <h2 id="next-title">
                  {watched.size ? 'Next up' : 'Start here'}: {next.step.name}
                </h2>
                <p>{nextLine(next)}</p>
                <a className="gold" href={next.step.url} target="_blank" rel="noreferrer">
                  Enter {shortKind(next.step)}
                </a>
                <button type="button" className="plain" onClick={finishNext}>
                  I finished this {next.step.own ? 'project' : 'chapter'}
                </button>
              </>
            ) : (
              <>
                <h2 id="next-title">You finished the path</h2>
                <p>All {steps.length} gems are lit.</p>
              </>
            )}
          </section>
          <div className="prog">
            <div className="bar" aria-hidden="true">
              <i style={{ width: `${(100 * watched.size) / total}%` }} />
            </div>
            <p>
              {watched.size} of {total} chapters and projects done
            </p>
          </div>
        </div>
      </header>

      <div className="beam">
        <ol aria-label={`The ${steps.length} stops`}>
          {steps.map((s) => {
            const done = doneIn(s, watched)
            const name = `${s.number}. ${s.name}`
            return (
              <li key={s.id} className={s.id === here ? 'now' : undefined}>
                <button
                  type="button"
                  title={name}
                  aria-label={`${name}, ${countText(s, done)}`}
                  onClick={() => goTo(s)}
                >
                  <Gem fill={done / s.items.length} />
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      <main className="path">
        <header className="wrap">
          <h2>
            <span className="swash">Backend path</span>
          </h2>
          <p>
            {courses} courses and {steps.length - courses} projects. A gem fills with light as you finish its chapters.
          </p>
        </header>
        <div className="wrap">
          <ol className="cards">
            {steps.map((s) => (
              <StepCard
                key={s.id}
                step={s}
                watched={watched}
                now={s.id === here}
                folds={folds}
                open={isOpen(s.id)}
                onToggle={toggle}
                onTick={tick}
              />
            ))}
          </ol>
        </div>
      </main>

      <footer className="log-footer">
        <div className="wrap">
          <TicksFooter
            listKey={STORAGE_KEY}
            count={watched.size}
            makeFile={() => ticksFileOf(state)}
            readFile={readFile}
            onLoad={setState}
            onClear={() => setState(emptyState)}
          >
            <p className="made">
              The courses and chapters are the ones on Boot.dev's Backend path with Python and Go, as of{' '}
              {longDay(checked)}.
            </p>
            <p className="made">
              Made by Peter Mina in December 2026, in the style of Boot.dev. Boot.dev did not make this page.
            </p>
          </TicksFooter>
        </div>
      </footer>
    </div>
  )
}
