import { useMemo, type ReactNode } from 'react'
import { ListsNav } from '../../shared/ListsNav'
import { usePageSetup } from '../../shared/usePageSetup'
import { useSync } from '../../sync/context'
import { BlockList } from './components/BlockList'
import { Journal } from './components/Journal'
import { LoadFile, LogFile } from './components/LogFile'
import { Marks } from './components/Marks'
import { Next } from './components/Next'
import { Hang, Plate } from './components/Plates'
import { ChalkFilter, Tally } from './components/Tally'
import { Undo } from './components/Undo'
import { hasBegun, useDraft } from './draft'
import { bestLifts, currentBlock, kgOf, logOf, type Log } from './model'
import { useTraining } from './state'
import { CODE_URL } from './urls'
import './kholysthenics.css'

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
  return "My workouts aren't here yet. I load my log file once, and they come to every device."
}

/** Everyone else sees what it is and how it works. Not one number of mine. */
const Visitor = () => (
  <>
    <Wall
      intro="My weighted calisthenics log. I tap every set here at the gym: it works without internet and tells me when to add weight. My numbers are private."
      kg={20}
      label="A 20 kg plate on a chain"
    >
      <a className="go" href={CODE_URL}>
        See the code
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
    {!['starting', 'saving', 'offline'].includes(status) && <LoadFile label="Load my log file" className="go" />}
  </Wall>
)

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
  const training = useTraining()
  const log = useMemo(() => logOf(training), [training])
  const [draft] = useDraft()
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
                  intro="My weighted calisthenics log: Pull, Push, Legs and Supersets. I log every set here, and the page tells me when to add weight."
                  kg={kg ?? 20}
                  label={kg ? `${kg} kg of plates on a chain` : 'A 20 kg plate on a chain'}
                >
                  {block && (
                    <Next
                      block={block}
                      last={done.at(-1)}
                      begun={draft !== null && draft.id === block.next?.id && hasBegun(draft)}
                    />
                  )}
                </Wall>
                {done.length > 0 && <Marks log={log} />}
              </>
            )}
          </header>
        </div>
      </div>
      {mine && (
        <main>
          {block && (
            <BlockList block={block}>
              <Undo sessions={training.sessions} />
            </BlockList>
          )}
          <Best log={log} />
          <Journal log={log} />
          <LogFile sessions={training.sessions} last={block?.to} />
        </main>
      )}
      <footer className="wrap">{isMe && 'Only I can see these numbers. '}Made by Peter Mina in December 2026.</footer>
    </div>
  )
}
