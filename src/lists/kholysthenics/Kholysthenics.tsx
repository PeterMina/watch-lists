import type { ReactNode } from 'react'
import { useDay } from '../../shared/clock'
import { plural } from '../../shared/format'
import { ListsNav } from '../../shared/ListsNav'
import { usePageSetup } from '../../shared/usePageSetup'
import { useSync } from '../../sync/context'
import { BlockList } from './components/BlockList'
import { Journal } from './components/Journal'
import { Next } from './components/Next'
import { Hang, Plate } from './components/Plates'
import { ChalkFilter, Tally } from './components/Tally'
import { bestLifts, currentBlock, kgOf, months, since, type Log } from './model'
import { useLog } from './state'
import { APP_URL } from './urls'
import './kholysthenics.css'

const CODE_URL = 'https://github.com/PeterMina/kholysthenics-app'

/** The dark wall at the top: the name, the plates on their chain, and what's under them. */
const Wall = ({ intro, kg, label, children }: { intro: string; kg: number; label: string; children?: ReactNode }) => (
  <div className="top">
    <div>
      <h1>Kholysthenics</h1>
      <p className="intro">{intro}</p>
      {children}
    </div>
    <div className="belt">
      <Hang kg={kg} drop={230} label={label} />
    </div>
  </div>
)

/** What I say to myself when there are no workouts to show. */
function noteFor(status: string) {
  if (status === 'starting' || status === 'saving') return 'Getting my workouts from my account…'
  if (status === 'offline') return "I'm offline. My workouts come back when I'm online."
  return "My workouts aren't here yet. Open this site once on the phone where I use the app, and they come to every device."
}

/** Everyone else sees what it is and how it works. Not one number of mine. */
const Visitor = () => (
  <>
    <Wall
      intro="My weighted calisthenics log. I built the phone app that keeps it: it works without internet and tells me when to add weight. My numbers are private."
      kg={20}
      label="A 20 kg plate on a chain"
    >
      <a className="go" href={CODE_URL}>
        See the app's code
      </a>
    </Wall>
    <div className="rules">
      <div>
        <div className="pic">
          <Tally n={5} />
          <Tally n={3} from={7} />
        </div>
        <h2>Every session is a mark</h2>
        <p>Pull, Push, Legs, Supersets, then again.</p>
      </div>
      <div>
        <div className="pic">
          <Plate kg={10} />
          <Plate kg={15} />
          <Plate kg={20} />
          <Plate kg={25} />
        </div>
        <h2>Three full sets earn more weight</h2>
        <p>All three at the top of the range, and the next plate goes on.</p>
      </div>
      <div>
        <div className="pic">
          <Tally n={2} from={3} />
          <i className="gap" />
          <Tally n={1} from={9} />
        </div>
        <h2>Miss a day, owe nothing</h2>
        <p>The next session just moves to today.</p>
      </div>
    </div>
  </>
)

const Nothing = ({ status }: { status: string }) => (
  <Wall intro="My weighted calisthenics log: Pull, Push, Legs and Supersets." kg={20} label="A 20 kg plate on a chain">
    <p className="note">{noteFor(status)}</p>
    <a className="go" href={APP_URL}>
      Open the app
    </a>
  </Wall>
)

/** A mark for every session, month by month. */
function Marks({ log }: { log: Log }) {
  const all = months(log)
  const before = (i: number) => all.slice(0, i).reduce((n, m) => n + m.done, 0)
  return (
    <section className="marks" aria-labelledby="marks">
      <h2 id="marks">
        {plural(before(all.length), 'session')} since {since(log, useDay())}
      </h2>
      <ul>
        {all.map(({ month, name, done }, i) => (
          <li key={month}>
            <Tally n={done} from={before(i)} />
            <span>
              {name} <b>{done}</b>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Best({ log }: { log: Log }) {
  const lifts = bestLifts(log)
  if (!lifts.length) return null
  return (
    <section className="best" aria-labelledby="best">
      <div className="wrap">
        <div className="head">
          <h2 id="best">My best lifts</h2>
          <p>Added weight, on top of my own.</p>
        </div>
        {lifts.map(({ name, kg }) => (
          <figure key={name}>
            <Hang kg={kg} drop={70} />
            <figcaption>
              <strong>+{kg} kg</strong>
              <span>{name}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

/** My weighted calisthenics: the next session, a chalk mark for every one I did, and my best lifts. Only I see the numbers. */
export default function Kholysthenics() {
  usePageSetup('Kholysthenics', '#14181d')
  const { isMe, status } = useSync()
  const log = useLog()
  const mine = isMe && log.sessions.length > 0
  const block = mine ? currentBlock(log) : null
  const kg = (block?.next && kgOf(block.next)) || null
  const done = mine ? log.sessions.flatMap((s) => (s.status === 'done' ? [s.date!] : [])).sort() : []

  return (
    <div className={`khol-page${mine ? '' : ' plain'}`}>
      <ChalkFilter />
      <div className="wall">
        <div className="wrap">
          <ListsNav current="kholysthenics" />
          <header>
            {!isMe ? (
              <Visitor />
            ) : !mine ? (
              <Nothing status={status} />
            ) : (
              <>
                <Wall
                  intro="My weighted calisthenics log: Pull, Push, Legs and Supersets. I log every set in the app I built, and this page shows where I am."
                  kg={kg ?? 20}
                  label={kg ? `${kg} kg of plates on a chain` : 'A 20 kg plate on a chain'}
                >
                  {block && <Next block={block} last={done.at(-1)} />}
                </Wall>
                {done.length > 0 && <Marks log={log} />}
              </>
            )}
          </header>
        </div>
      </div>
      {mine && (
        <main>
          {block && <BlockList block={block} />}
          <Best log={log} />
          <Journal log={log} />
        </main>
      )}
      <footer className="wrap">
        {isMe && 'The numbers come from the Kholysthenics app. Only I can see them. '}Made by Peter Mina in December
        2026.
      </footer>
    </div>
  )
}
