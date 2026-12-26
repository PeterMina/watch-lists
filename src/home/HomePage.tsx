import { Fragment } from 'react'
import { SiteTabs } from '../shared/SiteTabs'
import { usePageSetup } from '../shared/usePageSetup'
import { Streak } from '../streak/Streak'
import { AccountBar } from '../sync/AccountBar'
import { useSync } from '../sync/context'
import { SignInLink } from '../sync/SignInLink'
import { Dashboard } from './Dashboard'
import { GroupCards } from './GroupCards'
import { GROUPS } from './groups'
import { usePlaces } from './usePlaces'
import { Worlds } from './Worlds'
import '../lists/bible/cloths.css'
import './home.css'
import './worlds.css'

/**
 * For anyone: a tall picture and a card for every list, showing where you are in it. For me, signed in: my dashboard.
 * A build with no sign-in can't tell who it is, so it stays with the cards.
 */
export default function HomePage() {
  usePageSetup("What I'm watching and learning", '#e3e7eb')
  const { signedIn, enabled, isMe } = useSync()
  const places = usePlaces()

  const footer = (
    <footer>
      Made by Peter Mina in December 2026.{' '}
      {signedIn
        ? 'Your ticks are saved in this browser and in your account.'
        : 'Your ticks are saved in your own browser.'}
      <SignInLink />
    </footer>
  )
  if (enabled && isMe)
    return (
      <div className="home-page mine">
        <div className="wrap">
          <AccountBar />
          <SiteTabs current="lists" />
          <Dashboard places={places} />
          {footer}
        </div>
      </div>
    )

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
      <Worlds at={places.where} />
      <div className="wrap">
        <main>
          {GROUPS.map(({ id, name }) => (
            <Fragment key={id}>
              <h2 className="group">{name}</h2>
              <GroupCards id={id} at={places} />
            </Fragment>
          ))}
        </main>

        {footer}
      </div>
    </div>
  )
}
