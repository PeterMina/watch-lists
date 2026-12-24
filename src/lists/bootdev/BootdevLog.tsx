import { Fragment, useMemo, useState, type ChangeEvent } from 'react'
import { flushSync } from 'react-dom'
import { longDay } from '../../shared/format'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { TicksFooter } from '../../shared/TicksFooter'
import { useHold } from '../../shared/useHold'
import { useMedia } from '../../shared/useMedia'
import { usePageSetup } from '../../shared/usePageSetup'
import { Beam } from './components/Beam'
import { Emblem } from './components/Emblem'
import { Gate } from './components/Gate'
import { Icon } from './components/Icon'
import { Mentor } from './components/Mentor'
import { StepCard } from './components/StepCard'
import { isFinished, nextItem, nextLine, pathDone, setTick, shortKind, STAGES, stepsOf, talk, type Step } from './model'
import {
  bootdevPath,
  emptyState,
  moreChecked,
  parseState,
  readFile,
  serializeState,
  STORAGE_KEY,
  ticksFileOf,
  type BootdevState,
} from './state'
import './bootdev.css'

const { steps, more, total, checked } = bootdevPath
const others = more.flatMap((g) => g.steps)
const courses = steps.filter((s) => s.kind === 'Course').length
/** Ticks on chapters: a project of your own has none */
const chaptersDone = (watched: ReadonlySet<string>) =>
  [...watched].filter((id) => !bootdevPath.byId[id].step.own).length
/** "Python for Beginners, Linux, Git" */
const listOf = (part: Step[]) =>
  part
    .filter((s) => s.kind === 'Course')
    .map((s) => s.name.replace(/^Learn (How to )?/, ''))
    .join(', ')

/** Boot.dev Log: the Backend path with Python and Go, made the way Boot.dev makes its own pages: a new wall for each part. */
export default function BootdevLog() {
  usePageSetup('Boot.dev Log: the Backend path with Python and Go', '#202330')
  const [state, setState] = useStoredState<BootdevState>(STORAGE_KEY, parseState, serializeState)
  const folds = useMedia('(max-width: 760px)')
  /** On a phone only the card you're at is open. These are the ones you opened or closed yourself. */
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set())
  /** The other courses fold on every screen: there are twenty of them. */
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const hold = useHold()

  const { watched } = state
  const next = useMemo(() => nextItem(bootdevPath, watched), [watched])
  const here = next?.step.id
  const isOpen = ({ id, number }: Step) => (number ? flipped.has(id) !== (id === here) : opened.has(id))

  const toggle = ({ id, number }: Step) =>
    (number ? setFlipped : setOpened)((f) => {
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

  const chapters = chaptersDone(watched)
  const onPath = pathDone(bootdevPath, watched)
  const finished = steps.filter((s) => isFinished(s, watched))
  const coursesDone = finished.filter((s) => s.kind === 'Course').length
  const othersDone = others.filter((s) => isFinished(s, watched))
  const words = talk(bootdevPath, watched)

  /** Goes to a card, and opens it. */
  const goTo = (step: Step) => {
    if (!isOpen(step)) flushSync(() => toggle(step))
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
        <Gate steps={steps} watched={watched} here={here} />
        <div className="wrap">
          <h1>
            <span className="swash">Boot.dev Log</span>
          </h1>
          <p className="lead">The Backend path with Python and Go, from the first line of Python to finding a job.</p>
          {next && (
            <>
              <a className="gold" href={next.step.url} target="_blank" rel="noreferrer">
                Enter {shortKind(next.step)}
              </a>
              <p className="aside">
                ({next.step.name}
                {!next.step.own && `, chapter ${next.number}`})
              </p>
            </>
          )}
          <div className="prog">
            <div className="bar" aria-hidden="true">
              <i style={{ width: `${(100 * onPath) / total}%` }} />
            </div>
            <p>
              {onPath} of {total} chapters and projects done
            </p>
          </div>
        </div>
      </header>
      <Beam fill={onPath / total} />

      <main>
        <section className="wall black" aria-labelledby="next-title">
          <div className="wrap talk">
            <h2 id="next-title">
              <span className="swash">{next ? (onPath ? 'Next up' : 'Start here') : 'You finished the path'}</span>
            </h2>
            {next && (
              <p className="lead">
                {next.step.name}
                <br />
                {nextLine(next)}
              </p>
            )}
            <div className="line">
              <span className="face me" aria-hidden="true">
                P
              </span>
              <p>{words.you}</p>
            </div>
            <div className="line">
              <Mentor />
              <p>
                <em>*{words.does}*</em>
                {words.says}
              </p>
            </div>
            {next && (
              <button type="button" className="pill" onClick={finishNext}>
                I finished this {next.step.own ? 'project' : 'chapter'}
              </button>
            )}
          </div>
        </section>
        <Beam />

        <section className="wall blue" aria-labelledby="sofar-title">
          <div className="wrap">
            <h2 id="sofar-title">
              <span className="swash">What you have done so far</span>
            </h2>
            <ul className="tiles">
              {(
                [
                  ['chapters', chapters, `${chapters === 1 ? 'chapter' : 'chapters'} done`],
                  ['courses', coursesDone, `of ${courses} courses done`],
                  ['projects', finished.length - coursesDone, `of ${steps.length - courses} projects done`],
                  ['more', othersDone.length, `of ${others.length} more done`],
                ] as const
              ).map(([icon, n, label]) => (
                <li key={icon}>
                  <Icon name={icon} />
                  <div>
                    <b>{n}</b>
                    <span>{label}</span>
                  </div>
                </li>
              ))}
            </ul>
            {finished.length + othersDone.length > 0 && (
              <ul className="won">
                {[...finished, ...othersDone].map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => goTo(s)}>
                      <Emblem id={s.id} />
                      <b>{s.name}</b>
                      <span>{s.own ? 'Your own project' : `All ${s.items.length} chapters`}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {STAGES.map((stage, i) => (
          <Fragment key={stage.id}>
            <Beam />
            <section
              className={`wall ${stage.id}`}
              id={`stage-${stage.id}`}
              aria-labelledby={`stage-${stage.id}-title`}
            >
              {i === 0 && (
                <div className="wrap map">
                  <h2>
                    <span className="swash">Backend path</span>
                  </h2>
                  <p className="lead">
                    {courses} courses and {steps.length - courses} projects, in three parts
                  </p>
                  <ul>
                    {STAGES.map((st) => {
                      const mine = stepsOf(bootdevPath, st)
                      const done = mine.filter((s) => isFinished(s, watched)).length
                      return (
                        <li key={st.id}>
                          <button type="button" onClick={() => goTo(mine.find((s) => s.id === here) ?? mine[0])}>
                            <b>
                              <Icon name={st.id} />
                              {st.name}
                            </b>
                            <span>
                              Stops {st.from} to {st.to}: {listOf(mine)}
                            </span>
                            <span>
                              {done} of {mine.length} done
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="beside">
                    Looking for C, AWS or AI? <a href="#more">{others.length} more courses</a> are under the path.
                  </p>
                </div>
              )}
              <div className="wrap">
                <h2 id={`stage-${stage.id}-title`} className={i === 0 ? 'small' : undefined}>
                  <span className="swash">{stage.name}</span>
                </h2>
                <ol className="cards" start={stage.from}>
                  {stepsOf(bootdevPath, stage).map((s) => (
                    <StepCard
                      key={s.id}
                      step={s}
                      watched={watched}
                      now={s.id === here}
                      folds={folds}
                      open={isOpen(s)}
                      onToggle={toggle}
                      onTick={tick}
                    />
                  ))}
                </ol>
              </div>
            </section>
          </Fragment>
        ))}
        <Beam />
        <section className="wall blue more" id="more" aria-labelledby="more-title">
          <div className="wrap">
            <h2 id="more-title">
              <span className="swash">More courses</span>
            </h2>
            <p className="lead">
              {others.length} more from Boot.dev. They aren't on the path, so take one whenever you like.
            </p>
            {more.map((g) => (
              <Fragment key={g.id}>
                <h3 id={`more-${g.id}`}>{g.name}</h3>
                <ul className="cards" aria-labelledby={`more-${g.id}`}>
                  {g.steps.map((s) => (
                    <StepCard
                      key={s.id}
                      step={s}
                      watched={watched}
                      now={false}
                      folds
                      open={isOpen(s)}
                      onToggle={toggle}
                      onTick={tick}
                    />
                  ))}
                </ul>
              </Fragment>
            ))}
          </div>
        </section>
      </main>
      <Beam />

      <footer className="log-footer">
        <div className="wrap">
          <TicksFooter
            listKey={STORAGE_KEY}
            count={watched.size}
            makeFile={() => ticksFileOf(state)}
            readFile={readFile}
            onLoad={setState}
            onClear={() => {
              setState(emptyState)
              setFlipped(new Set())
              setOpened(new Set())
            }}
          >
            <p className="made">
              The courses and chapters are the ones on Boot.dev's Backend path with Python and Go, as of{' '}
              {longDay(checked)}. The {others.length} under them are its other courses, as of {longDay(moreChecked)},
              without the TypeScript versions of the same ones.
            </p>
            <p className="made">
              Made by Peter Mina in December 2026, in the style of Boot.dev. Boot.dev did not make this page, and the
              owl is not their character.
            </p>
          </TicksFooter>
        </div>
      </footer>
    </div>
  )
}
