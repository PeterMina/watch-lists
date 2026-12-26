import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Beam } from '../lists/bootdev/components/Beam'
import { Mentor } from '../lists/bootdev/components/Mentor'
import { Guide } from '../lists/brilliant/components/Guide'
import { Pad } from '../lists/brilliant/components/Pad'
import type { ListSummary } from '../lists/one-pace/state'
import { useSync } from '../sync/context'
import { BibleCard } from './BibleCard'
import { CoursesCard } from './CoursesCard'
import { ElnahardaCard } from './ElnahardaCard'
import type { GroupId } from './groups'
import { KholysthenicsCard } from './KholysthenicsCard'
import type { Places } from './usePlaces'

interface ProgressProps {
  s: ListSummary
  /** What the numbers count: "episodes watched" */
  unit: string
  /** You did something here already. Usually: something is ticked. */
  started?: boolean
  label?: string
}

function Progress({ s, unit, started = s.done > 0, label = 'Next up' }: ProgressProps) {
  if (!started) {
    return (
      <>
        <p className="next">Nothing ticked yet.</p>
        <p className="count" />
        <div className="bar" aria-hidden="true">
          <i />
        </div>
      </>
    )
  }
  return (
    <>
      <p className="next">
        <b>{s.next ? label : 'All done'}</b>
        {s.next ?? 'Everything in the list is ticked.'}
      </p>
      <p className="count">
        {s.done} of {s.total} {unit}
      </p>
      <div className="bar" aria-hidden="true">
        <i style={{ width: `${((100 * s.done) / s.total).toFixed(1)}%` }} />
      </div>
    </>
  )
}

/** The books on the Deepstash card: colour, width and height. The eighth one leans. */
const BOOKS: [string, number, number][] = [
  ['#1d2f6f', 22, 66],
  ['#d6402b', 30, 58],
  ['#fff6e4', 18, 74],
  ['#0f7a6c', 26, 62],
  ['#ffb52e', 20, 70],
  ['#5b2a86', 28, 55],
  ['#2a1218', 18, 66],
  ['#8fd0ee', 24, 72],
  ['#d6402b', 18, 60],
  ['#fff6e4', 26, 68],
]

interface Props {
  at: Places
}

function Watching({ at: { conan, onePace, marvel } }: Props) {
  return (
    <div className="shelf three">
      <article className="show conan">
        <h3>Conan Pace</h3>
        <p className="what">The Black Organization story of Detective Conan, in order.</p>
        <Progress s={conan} unit="episodes watched" />
        <Link className="open" to="/conan-pace">
          Open Conan Pace
        </Link>
      </article>

      <article className="show onepace">
        <h3>
          One Pace <span>Log</span>
        </h3>
        <p className="what">Every One Pace part of One Piece, in order.</p>
        <Progress s={onePace} unit="watched" />
        <Link className="open" to="/one-pace-log">
          Open One Pace Log
        </Link>
      </article>

      <article className="show marvel">
        <h3>Marvel Pace</h3>
        <p className="what">Every Marvel Studios movie and show, in order.</p>
        <Progress s={marvel} unit="watched" />
        <Link className="open" to="/marvel-pace">
          Open Marvel Pace
        </Link>
      </article>
    </div>
  )
}

function Learning({ at: { english, bootdev, brilliant, deepstash, mine } }: Props) {
  return (
    <div className="shelf">
      <article className="show english">
        <div className="sign">
          <h3>English Log</h3>
        </div>
        <p className="what">RealLife English lessons, by movie and series.</p>
        <Progress s={english} unit="lessons watched" />
        <Link className="open" to="/english-log">
          Open English Log
        </Link>
      </article>

      <article className="show boot">
        <Beam fill={bootdev.done / bootdev.total} />
        <div className="top">
          <Mentor />
          <div>
            <h3>Boot.dev Log</h3>
            <p className="what">{bootdev.title[0].toUpperCase() + bootdev.title.slice(1)}, in order.</p>
          </div>
        </div>
        <Progress s={bootdev} unit="chapters and projects done" />
        <Link className="open" to="/bootdev-log">
          Open Boot.dev Log
        </Link>
      </article>

      <article className={`show bri ${brilliant.subject.toLowerCase()}`}>
        <h3>Brilliant Log</h3>
        <p className="what">Brilliant's 13 learning paths, course by course.</p>
        <div className="pads" aria-hidden="true">
          {brilliant.pads.map((done, i) => (
            <span key={i}>
              {i === brilliant.at && <Guide />}
              <Pad done={done} />
            </span>
          ))}
        </div>
        <Progress s={brilliant} unit="courses finished" />
        <Link className="open" to="/brilliant-log">
          Open Brilliant Log
        </Link>
      </article>

      <article className="show deep">
        <div className="books" aria-hidden="true">
          {BOOKS.map(([color, width, height], i) => (
            <i key={i} className={i === 7 ? 'lean' : undefined} style={{ width, height, backgroundColor: color }} />
          ))}
        </div>
        <h3>Deepstash Log</h3>
        <p className="what">Books from Deepstash, on my own shelf.</p>
        <Progress
          s={deepstash}
          unit="books finished"
          started={deepstash.reading || deepstash.done > 0}
          label={deepstash.reading ? 'Reading now' : 'Next up'}
        />
        <Link className="open" to="/deepstash-log">
          Open Deepstash Log
        </Link>
      </article>

      <CoursesCard mine={mine} />
    </div>
  )
}

function Training({ at: { training } }: Props) {
  return (
    <div className="shelf">
      <KholysthenicsCard mine={training} />
    </div>
  )
}

function Faith({ at: { elnaharda, bible } }: Props) {
  const { isMe } = useSync()
  return (
    <div className="shelf">
      <ElnahardaCard watched={elnaharda.watched} />
      {isMe && <BibleCard bible={bible} />}
    </div>
  )
}

const CARDS: Record<GroupId, (props: Props) => ReactNode> = {
  watching: Watching,
  learning: Learning,
  training: Training,
  faith: Faith,
}

/** The cards of one group: a card for every list in it, showing where I am. */
export function GroupCards({ id, at }: Props & { id: GroupId }) {
  const Cards = CARDS[id]
  return <Cards at={at} />
}
