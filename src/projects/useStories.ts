import { useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react'
import { errorCode } from '../sync/cloud'
import { SyncContext, useSync } from '../sync/context'
import type { Story } from './model'
import { storiesOf, type Stories } from './stories'
import { useAgain } from './useAgain'

export type StoriesView =
  /** Not me, or not signed in */
  | { state: 'visitor' }
  | { state: 'getting' }
  /** My account couldn't be reached, or it didn't want to answer */
  | { state: 'away'; offline: boolean }
  | { state: 'here'; stories: Story[] }

const nothing = () => () => {}
const VISITOR: StoriesView = { state: 'visitor' }
const GETTING: StoriesView = { state: 'getting' }

/** The answers that mean "your account said no" */
export const isRefused = (e: unknown) => ['permission-denied', 'unauthenticated'].includes(errorCode(e))
/** The answers that mean there's no internet, or far too little of it */
export const isOffline = (e: unknown) =>
  ['unavailable', 'deadline-exceeded', 'auth/network-request-failed'].includes(errorCode(e))

/** My stories, only while I'm signed in. After a file was loaded, and when the internet is back, it asks once more. */
export function useStories() {
  const engine = useContext(SyncContext)
  const { status, user } = useSync()
  const mine = useSyncExternalStore(engine ? engine.subscribe : nothing, () => (engine ? storiesOf(engine) : null))
  const [turn, setTurn] = useState(0)
  /** `lost`: there was no internet the last time it asked */
  const [answer, setAnswer] = useState<{ from: Stories; view: StoriesView; lost: boolean } | null>(null)
  const again = useCallback(() => setTurn((n) => n + 1), [])

  // `status` is here so it asks again when the account is back within reach. An answer it has isn't asked for twice.
  useEffect(() => {
    if (!mine) return
    let on = true
    mine.all().then(
      (stories) => on && setAnswer({ from: mine, view: { state: 'here', stories }, lost: false }),
      (e: unknown) => {
        if (!on) return
        const lost = isOffline(e)
        setAnswer((had) => ({
          from: mine,
          // the stories already on the page stay there
          view: had?.from === mine && had.view.state === 'here' ? had.view : { state: 'away', offline: lost },
          lost,
        }))
      },
    )
    return () => {
      on = false
    }
  }, [mine, turn, status])
  // a load is over, also one that began before I left the page and came back
  useEffect(() => mine?.subscribe(() => mine.sending() || again()), [mine, again])
  // signed out: not kept in memory either
  useEffect(() => () => setAnswer(null), [mine])
  useAgain(!!mine && !!answer?.lost, again)

  let view = VISITOR
  if (mine) view = answer?.from === mine ? answer.view : GETTING
  else if (user && status === 'starting') view = GETTING
  else if (user && status === 'offline') view = { state: 'away', offline: true }
  return { mine, view }
}

/** What to say while there are no stories to show, or "". */
export function storiesNote(view: StoriesView): string {
  if (view.state === 'getting') return 'Getting my stories from my account…'
  if (view.state === 'away')
    return view.offline
      ? "I'm offline. My stories come back when I'm online."
      : "My account didn't give my stories. Reload the page to try again."
  if (view.state === 'here' && !view.stories.length)
    return "My stories aren't here yet. Load them from a file, at the bottom of this page."
  return ''
}
