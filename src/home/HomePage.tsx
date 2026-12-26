import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { bibleSummary, readBibleState } from '../lists/bible/state'
import { Beam } from '../lists/bootdev/components/Beam'
import { Mentor } from '../lists/bootdev/components/Mentor'
import { bootdevSummary, readBootdevState } from '../lists/bootdev/state'
import { Guide } from '../lists/brilliant/components/Guide'
import { Pad } from '../lists/brilliant/components/Pad'
import { brilliantSummary, readBrilliantState } from '../lists/brilliant/state'
import { conanSummary, readConanState } from '../lists/conan/state'
import { coursesSummary, readCoursesState } from '../lists/courses/state'
import { deepstashSummary, readDeepstashState } from '../lists/deepstash/state'
import { countIn, DAYS, episodeOn } from '../lists/elnaharda/model'
import { readElnahardaState } from '../lists/elnaharda/state'
import { useToday } from '../lists/elnaharda/useToday'
import { englishSummary, readEnglishState } from '../lists/english/state'
import { Hang } from '../lists/kholysthenics/components/Plates'
import { summaryOf, useLog } from '../lists/kholysthenics/state'
import { marvelSummary, readMarvelState } from '../lists/marvel/state'
import { onePaceSummary, readOnePaceState, type ListSummary } from '../lists/one-pace/state'
import { useDay } from '../shared/clock'
import { SiteTabs } from '../shared/SiteTabs'
import { onStored } from '../shared/storage'
import { usePageSetup } from '../shared/usePageSetup'
import { Streak } from '../streak/Streak'
import { AccountBar } from '../sync/AccountBar'
import { useSync } from '../sync/context'
import { SignInLink } from '../sync/SignInLink'
import { BibleCard } from './BibleCard'
import { CoursesCard } from './CoursesCard'
import { ElnahardaCard } from './ElnahardaCard'
import { KholysthenicsCard } from './KholysthenicsCard'
import { Worlds } from './Worlds'
import '../lists/bible/cloths.css'
import './home.css'
import './worlds.css'

/** Reads every list's progress again when another tab, or the account, changes it. */
function useSummaries() {
  const read = () => ({
    conan: conanSummary(readConanState()),
    onePace: onePaceSummary(readOnePaceState()),
    marvel: marvelSummary(readMarvelState()),
    english: englishSummary(readEnglishState()),
    bootdev: bootdevSummary(readBootdevState()),
    brilliant: brilliantSummary(readBrilliantState()),
    deepstash: deepstashSummary(readDeepstashState()),
    courses: coursesSummary(readCoursesState()),
    elnaharda: readElnahardaState(),
    bible: bibleSummary(readBibleState()),
  })
  const [summaries, setSummaries] = useState(read)
  useEffect(() => {
    const onStorage = () => setSummaries(read())
    window.addEventListener('storage', onStorage)
    const stop = onStored(onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
      stop()
    }
  }, [])
  return summaries
}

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

/** A card for every list, showing where you are in it: what I watch, what I learn, my training and my faith. */
export default function HomePage() {
  usePageSetup("What I'm watching and learning", '#e3e7eb')
  const { conan, onePace, marvel, english, bootdev, brilliant, deepstash, courses, elnaharda, bible } = useSummaries()
  const { signedIn, isMe } = useSync()
  const mine = isMe ? courses : []
  const lesson = mine.find((c) => c.next)
  const today = useToday()
  const log = useLog()
  const day = useDay()
  const training = isMe ? summaryOf(log, day) : null

  return (
    <div className="home-page">
      <div className="wrap">
        <AccountBar />
        <SiteTabs current="lists" />
        <header>
          <div>
            <h1>What I'm watching and learning</h1>
            <p className="lede">
              My lists in one place. Each card shows where I am. Open a list to tick what I've done.
            </p>
          </div>
          <Streak />
        </header>
      </div>
      <Worlds
        at={{
          'conan-pace': { ...conan, unit: 'episodes watched' },
          'one-pace-log': { ...onePace, unit: 'watched' },
          'marvel-pace': { ...marvel, unit: 'watched' },
          'english-log': { ...english, unit: 'lessons watched' },
          'bootdev-log': { ...bootdev, unit: 'chapters and projects done' },
          'brilliant-log': { ...brilliant, unit: 'courses finished' },
          'deepstash-log': { ...deepstash, unit: 'books finished' },
          'my-courses': mine.length
            ? {
                done: mine.reduce((n, c) => n + c.done, 0),
                total: mine.reduce((n, c) => n + c.total, 0),
                unit: 'lessons done',
                next: lesson?.next,
                arabic: lesson?.id === 'film',
              }
            : { done: 0, total: 2, unit: 'courses finished' },
          kholysthenics: training?.total
            ? {
                done: training.done,
                total: training.total,
                unit: 'sessions done in this block',
                next: training.next,
                art: <Hang kg={training.kg || 20} drop={190} />,
              }
            : { say: 'My weighted calisthenics log' },
          elnaharda: {
            // the days that move are extra: they aren't among the 365
            done: countIn(DAYS, elnaharda.watched),
            total: DAYS.length,
            unit: 'days watched',
            next: episodeOn(today)?.names[0],
            arabic: true,
          },
          'holy-bible': { ...bible, unit: 'episodes watched', arabic: true },
        }}
      />
      <div className="wrap">
        <main>
          <h2 className="group">Watching</h2>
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
          <h2 className="group">Learning</h2>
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
                  <i
                    key={i}
                    className={i === 7 ? 'lean' : undefined}
                    style={{ width, height, backgroundColor: color }}
                  />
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
          <h2 className="group">Training</h2>
          <div className="shelf">
            <KholysthenicsCard mine={training} />
          </div>
          <h2 className="group">Faith</h2>
          <div className="shelf">
            <ElnahardaCard watched={elnaharda.watched} />
            {isMe && <BibleCard bible={bible} />}
          </div>
        </main>

        <footer>
          Made by Peter Mina in December 2026.{' '}
          {signedIn
            ? 'Your ticks are saved in this browser and in your account.'
            : 'Your ticks are saved in your own browser.'}
          <SignInLink />
        </footer>
      </div>
    </div>
  )
}
