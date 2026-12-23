import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { conanSummary, readConanState } from '../lists/conan/state'
import { englishSummary, readEnglishState } from '../lists/english/state'
import { marvelSummary, readMarvelState } from '../lists/marvel/state'
import { onePaceSummary, readOnePaceState, type ListSummary } from '../lists/one-pace/state'
import { onStored } from '../shared/storage'
import { usePageSetup } from '../shared/usePageSetup'
import { AccountBar } from '../sync/AccountBar'
import { useSync } from '../sync/context'
import { SignInLink } from '../sync/SignInLink'
import './home.css'

/** Reads every list's progress again when another tab, or the account, changes it. */
function useSummaries() {
  const read = () => ({
    conan: conanSummary(readConanState()),
    onePace: onePaceSummary(readOnePaceState()),
    marvel: marvelSummary(readMarvelState()),
    english: englishSummary(readEnglishState()),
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

function Progress({ s, unit }: { s: ListSummary; unit?: string }) {
  if (!s.done) {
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
        <b>{s.next ? 'Next up' : 'All done'}</b>
        {s.next ?? 'Everything in the list is ticked.'}
      </p>
      <p className="count">
        {s.done} of {s.total}
        {unit ? ` ${unit}` : ''} watched
      </p>
      <div className="bar" aria-hidden="true">
        <i style={{ width: `${((100 * s.done) / s.total).toFixed(1)}%` }} />
      </div>
    </>
  )
}

/** "What I'm watching": a card for every list, showing where you are in it. */
export default function HomePage() {
  usePageSetup("What I'm watching", '#e3e7eb')
  const { conan, onePace, marvel, english } = useSummaries()
  const { signedIn } = useSync()

  return (
    <div className="home-page">
      <div className="wrap">
        <AccountBar />
        <header>
          <h1>What I'm watching</h1>
          <p className="lede">
            My watch lists in one place. Each card shows where I am. Open a list to tick what I've watched.
          </p>
        </header>

        <main className="shelf">
          <article className="show conan">
            <h2>Conan Pace</h2>
            <p className="what">The Black Organization story of Detective Conan, in order.</p>
            <Progress s={conan} unit="episodes" />
            <Link className="open" to="/conan-pace">
              Open Conan Pace
            </Link>
          </article>

          <article className="show onepace">
            <h2>
              One Pace <span>Log</span>
            </h2>
            <p className="what">Every One Pace part of One Piece, in order.</p>
            <Progress s={onePace} />
            <Link className="open" to="/one-pace-log">
              Open One Pace Log
            </Link>
          </article>

          <article className="show marvel">
            <h2>Marvel Pace</h2>
            <p className="what">Every Marvel Studios movie and show, in order.</p>
            <Progress s={marvel} />
            <Link className="open" to="/marvel-pace">
              Open Marvel Pace
            </Link>
          </article>

          <article className="show english">
            <h2>English Log</h2>
            <p className="what">The movies, series and RealLife lessons I watch to learn English.</p>
            {english.total ? (
              <Progress s={english} />
            ) : (
              <>
                <p className="next">Nothing added yet.</p>
                <p className="count" />
                <div className="bar" aria-hidden="true">
                  <i />
                </div>
              </>
            )}
            <Link className="open" to="/english-log">
              Open English Log
            </Link>
          </article>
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
