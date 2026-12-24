import { Fragment, useLayoutEffect, useRef, useState, type ChangeEvent, type MouseEvent } from 'react'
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
import { PathPicker } from './components/PathPicker'
import { StepCard } from './components/StepCard'
import {
  isFinished,
  markChapter,
  markLesson,
  nextItem,
  nextLesson,
  nextLine,
  pathDone,
  shortKind,
  sizeOf,
  stepsOf,
  talk,
  type Item,
  type Marks,
  type PathId,
  type Step,
} from './model'
import {
  bootdevPath,
  checked,
  emptyState,
  itemOf,
  parseState,
  pathOf,
  readFile,
  serializeState,
  STORAGE_KEY,
  ticksFileOf,
  type BootdevState,
} from './state'
import './bootdev.css'

/** Ticks on chapters: a project of your own has none */
const chaptersDone = (watched: ReadonlySet<string>) =>
  [...watched].filter((id) => !bootdevPath.byId[id].step.own).length
/** "Python for Beginners, Linux, Git" */
const listOf = (part: Step[]) =>
  part
    .filter((s) => s.kind === 'Course')
    .map((s) => s.name.replace(/^Learn (How to )?/, ''))
    .join(', ')

/** Boot.dev Log: its learning paths and all its courses, made the way Boot.dev makes its own pages: a wall for each part. */
export default function BootdevLog() {
  const [state, setState] = useStoredState<BootdevState>(STORAGE_KEY, parseState, serializeState)
  const { watched, lessons } = state
  const path = pathOf(state.path)
  const { steps, stages, more, total } = path
  usePageSetup(`Boot.dev Log: ${path.title}`, '#202330')
  const folds = useMedia('(max-width: 760px)')
  /** On a phone only the card you're at is open. These are the ones you opened or closed yourself. */
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set())
  /** The other courses fold on every screen: there are many of them. */
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const hold = useHold()

  const next = nextItem(path, watched)
  const here = next?.step.id
  const lesson = next && nextLesson(next.item, lessons)
  const isOpen = ({ id, number }: Step) => (number ? flipped.has(id) !== (id === here) : opened.has(id))

  const toggle = ({ id, number }: Step) =>
    (number ? setFlipped : setOpened)((f) => {
      const n = new Set(f)
      if (!n.delete(id)) n.add(id)
      return n
    })

  /** You ticked something in a card: the page stays under your finger. */
  const change = (target: HTMLElement, id: string, mark: (m: Marks) => Marks) => {
    hold(target)
    const { step } = path.byId[id]
    const now = nextItem(path, mark(state).watched)?.step.id
    // you moved on to another stop: its card opens too, and the one you're ticking in stays open
    if (now !== here) setFlipped(new Set(step.id === now || !step.number ? [] : [step.id]))
    setState((s) => ({ ...s, ...mark(s) }))
  }
  const tick = (e: ChangeEvent<HTMLInputElement>, id: string) => {
    const on = e.target.checked
    change(e.target, id, (m) => markChapter(m, itemOf(id), on))
  }
  const tickLesson = (e: ChangeEvent<HTMLInputElement>, item: Item, id: string) => {
    const on = e.target.checked
    change(e.target, item.id, (m) => markLesson(m, item, id, on))
  }

  /** The button you just pressed may go away: the keyboard's place moves to the one that is left. */
  const buttons = useRef<HTMLDivElement>(null)
  const pressed = useRef(false)
  useLayoutEffect(() => {
    if (pressed.current && document.activeElement === document.body)
      buttons.current?.querySelector('button')?.focus({ preventScroll: true })
    pressed.current = false
  })
  const finish = (mark: (m: Marks) => Marks) => {
    pressed.current = true
    setFlipped(new Set())
    setState((s) => ({ ...s, ...mark(s) }))
  }

  const choose = (e: MouseEvent<HTMLButtonElement>, id: PathId) => {
    hold(e.currentTarget)
    setFlipped(new Set())
    setState((s) => ({ ...s, path: id }))
  }

  const others = more.flatMap((t) => t.steps)
  const courses = steps.filter((s) => s.kind === 'Course').length
  const chapters = chaptersDone(watched)
  const onPath = pathDone(path, watched)
  const finished = steps.filter((s) => isFinished(s, watched))
  const coursesDone = finished.filter((s) => s.kind === 'Course').length
  const othersDone = others.filter((s) => isFinished(s, watched))
  const words = talk(path, watched)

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
          <p className="lead">
            {path.title[0].toUpperCase() + path.title.slice(1)}, from the first line of Python to finding a job.
          </p>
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
            {lesson && (
              <p className="aside">
                Lesson {lesson.number} of {next!.item.lessons.length}: {lesson.lesson.name}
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
              <div className="finish" ref={buttons}>
                {lesson && (
                  <button
                    type="button"
                    className="pill"
                    onClick={() => finish((m) => markLesson(m, next.item, lesson.lesson.id, true))}
                  >
                    I finished this lesson
                  </button>
                )}
                <button type="button" className="pill" onClick={() => finish((m) => markChapter(m, next.item, true))}>
                  I finished this {next.step.own ? 'project' : 'chapter'}
                </button>
              </div>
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

        {stages.map((stage, i) => (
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
                    <span className="swash">Learning paths</span>
                  </h2>
                  <p className="lead">Follow one of the four. A course that is on two of them needs only one tick.</p>
                  <PathPicker watched={watched} chosen={path.id} onChoose={choose} />
                  <h3 id="parts">
                    {path.name}: {sizeOf(path)}, in three parts
                  </h3>
                  <ul className="parts">
                    {stages.map((st) => {
                      const mine = stepsOf(path, st)
                      const done = mine.filter((s) => isFinished(s, watched)).length
                      return (
                        <li key={st.id}>
                          <button type="button" onClick={() => goTo(mine.find((s) => s.id === here) ?? mine[0])}>
                            <b>
                              <Icon name={st.icon} />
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
                    Looking for another course, like C? <a href="#more">{others.length} more courses</a> are under the
                    path.
                  </p>
                </div>
              )}
              <div className="wrap">
                <h2 id={`stage-${stage.id}-title`} className={i === 0 ? 'small' : undefined}>
                  <span className="swash">{stage.name}</span>
                </h2>
                <ol className="cards" start={stage.from}>
                  {stepsOf(path, stage).map((s) => (
                    <StepCard
                      key={s.id}
                      step={s}
                      marks={state}
                      now={s.id === here ? next!.item.id : undefined}
                      folds={folds}
                      open={isOpen(s)}
                      onToggle={toggle}
                      onTick={tick}
                      onLesson={tickLesson}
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
              Every other course on Boot.dev: {others.length} that aren't on your path. Take one whenever you like.
            </p>
            {more.map((g) => (
              <Fragment key={g.id}>
                <h3 id={`more-${g.id}`}>{g.name}</h3>
                <ul className="cards" aria-labelledby={`more-${g.id}`}>
                  {g.steps.map((s) => (
                    <StepCard
                      key={s.id}
                      step={s}
                      marks={state}
                      folds
                      open={isOpen(s)}
                      onToggle={toggle}
                      onTick={tick}
                      onLesson={tickLesson}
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
            count={watched.size + lessons.size}
            makeFile={() => ticksFileOf(state)}
            readFile={(name, text) => readFile(name, text, path.id)}
            onLoad={(s) => setState(s, { fromFile: true })}
            onClear={() => {
              setState((s) => ({ ...emptyState, path: s.path }))
              setFlipped(new Set())
              setOpened(new Set())
            }}
          >
            <p className="made">
              The paths, courses, chapters and lesson names are the ones on Boot.dev, as of {longDay(checked)}.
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
