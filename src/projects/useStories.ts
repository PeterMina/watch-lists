import { useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react'
import { errorCode } from '../sync/cloud'
import { SyncContext, useSync } from '../sync/context'
import type { Story } from './model'
import { storiesOf, type Stories } from './stories'

export type StoriesView =
  /** Not me, or not signed in */
  | { state: 'visitor' }
  | { state: 'getting' }
  /** My account couldn't be reached, or it said no */
  | { state: 'away'; refused: boolean }
  | { state: 'here'; stories: Story[] }

const nothing = () => () => {}
const VISITOR: StoriesView = { state: 'visitor' }
const GETTING: StoriesView = { state: 'getting' }

/** The answers that mean "your account said no". Anything else is a connection that didn't work. */
export const isRefused = (e: unknown) => ['permission-denied', 'unauthenticated'].includes(errorCode(e))

/** My stories, only while I'm signed in. `again` asks the account once more, after a file was loaded. */
export function useStories() {
  const engine = useContext(SyncContext)
  const { status, user } = useSync()
  const mine = useSyncExternalStore(engine ? engine.subscribe : nothing, () => (engine ? storiesOf(engine) : null))
  const [turn, setTurn] = useState(0)
  const [answer, setAnswer] = useState<{ from: Stories; view: StoriesView } | null>(null)

  // `status` is here so it asks again when the account is back within reach. An answer it has isn't asked for twice.
  useEffect(() => {
    if (!mine) return
    let on = true
    const say = (view: StoriesView) => on && setAnswer({ from: mine, view })
    mine.all().then(
      (stories) => say({ state: 'here', stories }),
      (e: unknown) => say({ state: 'away', refused: isRefused(e) }),
    )
    return () => {
      on = false
    }
  }, [mine, turn, status])

  let view = VISITOR
  if (mine) view = answer?.from === mine ? answer.view : GETTING
  else if (user && status === 'starting') view = GETTING
  else if (user && status === 'offline') view = { state: 'away', refused: false }
  return { mine, view, again: useCallback(() => setTurn((n) => n + 1), []) }
}

/** What to say while there are no stories to show, or "". */
export function storiesNote(view: StoriesView): string {
  if (view.state === 'getting') return 'Getting my stories from my account…'
  if (view.state === 'away')
    return view.refused
      ? "My account didn't give my stories. Reload the page to try again."
      : "I'm offline. My stories come back when I'm online."
  if (view.state === 'here' && !view.stories.length)
    return "My stories aren't here yet. Load them from a file, at the bottom of this page."
  return ''
}
