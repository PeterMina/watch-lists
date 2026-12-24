import { createContext, useContext, useSyncExternalStore } from 'react'
import type { SyncEngine, SyncView } from './engine'
import type { ListKey } from './lists'

/** Added to "Clear" questions, when a Clear reaches the account too. */
const CLEAR_NOTES = {
  now: ' This also clears them in your account.',
  'next-sign-in': ' This also clears them in your account the next time you sign in here.',
}

export const SyncContext = createContext<SyncEngine | null>(null)

const OFF: SyncView = { status: 'off', user: null, message: '' }
const nothing = () => () => {}
const off = () => OFF

/** Sync's state for the page. With no Firebase project set up, it's always "off" and `enabled` is false. */
export function useSync() {
  const engine = useContext(SyncContext)
  const view = useSyncExternalStore(engine ? engine.subscribe : nothing, engine ? engine.view : off)
  const signedIn = ['saving', 'saved', 'offline', 'error'].includes(view.status) && view.user !== null
  return {
    ...view,
    enabled: engine !== null,
    /** Ticks are going to the account (or will, once back online). */
    signedIn,
    /**
     * It's me: show what only I may see. Also while a browser that was signed in is still connecting,
     * and on a build with no sign-in at all, where everything is only in this browser.
     */
    isMe: engine === null || signedIn || (view.status === 'starting' && view.user !== null),
    signIn: () => void engine?.signIn(),
    signOut: () => void engine?.signOut(),
    preload: () => engine?.preload(),
    /** What to add to a list's "Clear" question. Ask when it's clicked: signing in or out changes it. */
    clearNote: (key: ListKey) => {
      const reaches = engine?.clearReaches(key)
      return reaches ? CLEAR_NOTES[reaches] : ''
    },
  }
}
