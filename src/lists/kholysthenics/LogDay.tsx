import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useDay } from '../../shared/clock'
import { isoDay, weekdayText } from '../../shared/format'
import { usePageSetup } from '../../shared/usePageSetup'
import { useSync } from '../../sync/context'
import { LiftSets } from './components/LiftSets'
import { LogBar } from './components/LogBar'
import { Marks } from './components/Marks'
import { Hang } from './components/Plates'
import { Rest } from './components/Rest'
import { ChalkFilter } from './components/Tally'
import { Task } from './components/Task'
import { Undo } from './components/Undo'
import { blankDraft, entryOf, fitDraft, nextUp, tasksOf, useDraft, type Draft } from './draft'
import { logOf } from './model'
import { dueDay, lastSets, logDay, outcome, skipDay, type Change } from './rules'
import { readTraining, saveTraining, useTraining } from './state'
import { inLine, type TrainingSession } from './training'
import { LOG_PATH } from './urls'
import { chainLabel, outcomeWords } from './words'
import './kholysthenics.css'
import './log.css'

const NO_ROOM = 'This browser has no room to save it. Nothing was logged.'

interface DayProps {
  s: TrainingSession
  sessions: readonly TrainingSession[]
}

/** The day I'm training: tap every set, then log it. */
function Today({ s, sessions }: DayProps) {
  const navigate = useNavigate()
  const today = useDay()
  const [stored, setStored] = useDraft()
  const [problem, setProblem] = useState('')
  const draft = stored?.id === s._id ? fitDraft(stored, s) : blankDraft(s, today)
  /** Changes the newest draft, also when two taps come before the page is drawn again. */
  const change = (next: (d: Draft) => Partial<Draft>) => {
    setProblem('')
    setStored((d) => {
      const now = d?.id === s._id ? fitDraft(d, s) : blankDraft(s, isoDay())
      return { ...now, ...next(now) }
    })
  }

  const tasks = tasksOf(s)
  const work = tasks.filter((t) => t.id !== 'skill')
  const row = (task: (typeof tasks)[number]) => {
    const done = draft.marks[task.id] ?? 0
    return (
      <Task
        key={task.id}
        task={task}
        done={done}
        onMark={(n) => change((d) => ({ marks: { ...d.marks, [task.id]: n }, rest: n > done ? Date.now() : d.rest }))}
      />
    )
  }
  const chain = (key: string, load: number) => draft.kg[key] ?? load
  // the plates beside the page are for the lift I'm at
  const lift = s.lifts.find((l) => draft.sets[l.key].includes(null)) ?? s.lifts.at(-1)

  /** Saves what logging or skipping made, and shows it. */
  const save = (made: Change) => {
    if (!made.ok) return setProblem(made.problem)
    if (!saveTraining(made.sessions)) return setProblem(NO_ROOM)
    setStored((d) => d && { ...d, rest: null })
    navigate(LOG_PATH, { replace: true, state: { closed: s._id } })
  }

  return (
    <>
      <div className="wrap">
        <LogBar />
        <div className="cols">
          <div>
            <h1>
              Day {s.day} <span>{s.type}</span>
            </h1>
            <p className="today">
              {draft.date === today && 'Today, '}
              {weekdayText(draft.date || today)}
            </p>
            {tasks[0]?.id === 'skill' && (
              <section className="part" aria-labelledby="skill">
                <h2 id="skill">Skill first</h2>
                {row(tasks[0])}
              </section>
            )}
            {s.lifts.map((l) => {
              const kg = chain(l.key, l.load)
              return (
                <LiftSets
                  key={l.key}
                  lift={l}
                  sets={draft.sets[l.key]}
                  kg={kg}
                  before={lastSets(sessions, l.key, s.order)}
                  onKg={(to) => change((d) => ({ kg: { ...d.kg, [l.key]: to } }))}
                  onSet={(i, reps) =>
                    change((d) => ({
                      sets: {
                        ...d.sets,
                        [l.key]: d.sets[l.key].with(i, { reps, kg: l.bodyweight ? 0 : (d.kg[l.key] ?? l.load) }),
                      },
                      rest: d.sets[l.key][i] ? d.rest : Date.now(),
                    }))
                  }
                />
              )
            })}
            {work.length > 0 && (
              <section className="part" aria-labelledby="work">
                <h2 id="work">{s.lifts.length ? 'The rest' : 'The work'}</h2>
                <p className="how">Every tap is one set.</p>
                {[...new Set(work.map((t) => t.slot))].map((slot) => (
                  <div key={slot}>
                    <p className="slot">{slot}</p>
                    {work.filter((t) => t.slot === slot).map(row)}
                  </div>
                ))}
              </section>
            )}
            <section className="part" aria-labelledby="finish">
              <h2 id="finish">Finish</h2>
              <label>
                Notes, only for me
                <textarea
                  value={draft.notes}
                  placeholder="How it felt, what I changed"
                  onChange={(e) => change(() => ({ notes: e.target.value }))}
                />
              </label>
              <label>
                The day I trained
                <input
                  type="date"
                  value={draft.date}
                  max={today}
                  onChange={(e) => change(() => ({ date: e.target.value }))}
                />
              </label>
              <p className="err" role="alert">
                {problem}
              </p>
              <button
                type="button"
                className="main"
                onClick={() => save(logDay(readTraining().sessions, s._id, entryOf(draft, s)))}
              >
                Log day {s.day}
              </button>
              <Skip
                s={s}
                next={inLine(sessions).find((x) => x.order > s.order && x.status === 'planned')}
                onAsk={() => setProblem('')}
                onSkip={(why) => save(skipDay(readTraining().sessions, s._id, why))}
              />
            </section>
          </div>
          <div className="aside">
            <Hang
              kg={lift && !lift.bodyweight ? chain(lift.key, lift.load) : 0}
              drop={250}
              label={chainLabel(lift && !lift.bodyweight ? chain(lift.key, lift.load) : 0)}
            />
          </div>
        </div>
      </div>
      <Rest from={draft.rest} next={nextUp(draft, s)} day={s.day} />
    </>
  )
}

interface SkipProps {
  s: TrainingSession
  next: TrainingSession | undefined
  onAsk: () => void
  onSkip: (why: string) => void
}

function Skip({ s, next, onAsk, onSkip }: SkipProps) {
  const [asking, setAsking] = useState(false)
  const [why, setWhy] = useState('')
  const ask = (on: boolean) => {
    setAsking(on)
    onAsk()
  }
  return (
    <div className="skip">
      {asking ? (
        <>
          <label>
            Why? Only I can read this.
            <input
              autoFocus
              value={why}
              placeholder="Ill, travelling, no gym"
              onChange={(e) => setWhy(e.target.value)}
            />
          </label>
          <p className="how">The weights stay the same.{next && ` Day ${next.day} ${next.type} comes next.`}</p>
          <div className="two">
            <button type="button" onClick={() => onSkip(why)}>
              Skip day {s.day}
            </button>
            <button type="button" onClick={() => ask(false)}>
              Keep it
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="quiet" onClick={() => ask(true)}>
          Can't train? Skip day {s.day}
        </button>
      )}
    </div>
  )
}

/** A day I just logged or skipped: what it changed, and what's next. */
function Closed({ s, sessions }: DayProps) {
  const today = useDay()
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    title.current?.focus({ preventScroll: true })
  }, [])
  const skipped = s.status === 'skipped'
  const lifts = outcome(sessions, s)
  const next = inLine(sessions).find((x) => x.status === 'planned')
  const due = dueDay(sessions, today)
  // the chain, ready for the next time I do the first lift
  const [first] = lifts
  const plates = first && !s.lifts[0].bodyweight ? (first.next ?? first.kg) : 0
  const forDay = inLine(sessions).find((x) => x.status === 'planned' && x.lifts.some((l) => l.key === first?.key))
  const says: [string, string][] = skipped
    ? [['The weights stay the same.', '']]
    : lifts.map((o) => outcomeWords(o, s.lifts.find((l) => l.key === o.key)?.bodyweight))
  return (
    <div className="wrap logged">
      <LogBar logged />
      <div className="cols">
        <div>
          <h1 ref={title} tabIndex={-1}>
            Day {s.day} <span>{s.status === 'skipped' ? 'skipped' : 'logged'}</span>
          </h1>
          {says.map(([line, small]) => (
            <p className="res" key={line}>
              {line}
              {small && <small>{small}</small>}
            </p>
          ))}
          {next && due && (
            <p className="res">
              Next: day {next.day} {next.type}
              <small>{weekdayText(due)}, or any day after. Nothing is owed.</small>
            </p>
          )}
          <Undo sessions={sessions} only={s._id} />
        </div>
        {plates > 0 && (
          <div className="aside">
            <Hang kg={plates} drop={150} label={chainLabel(plates)} />
            <p>{forDay ? `On the chain for day ${forDay.day}` : 'On the chain for next time'}</p>
          </div>
        )}
      </div>
      {!skipped && <Marks log={logOf({ sessions: [...sessions] })} fresh />}
    </div>
  )
}

const Note = ({ children, link }: { children: ReactNode; link: string }) => (
  <div className="wrap nobody">
    <h1>Log a day</h1>
    <p className="today">{children}</p>
    <Link className="go" to="/kholysthenics">
      {link}
    </Link>
  </div>
)

/** Where I log my training. Only for me: everyone else, and I for a blink while the page opens, see nothing of it. */
export default function LogDay() {
  usePageSetup('Log my training', '#14181d')
  const { isMe } = useSync()
  const { sessions } = useTraining()
  const closed = (useLocation().state as { closed?: string } | null)?.closed
  const shown = sessions.find((s) => s._id === closed && s.status !== 'planned')
  const next = inLine(sessions).find((s) => s.status === 'planned')
  return (
    <main className="khol-page khol-log">
      <ChalkFilter />
      {!isMe ? (
        <Note link="See Kholysthenics">Only I can log here.</Note>
      ) : shown ? (
        <Closed key={shown._id} s={shown} sessions={sessions} />
      ) : next ? (
        <Today key={next._id} s={next} sessions={sessions} />
      ) : (
        <Note link="My page">There is no session to log.</Note>
      )}
    </main>
  )
}
