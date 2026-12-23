import { createContext, useContext, useSyncExternalStore } from 'react'
import type { SyncEngine, SyncView } from './engine'

/** Added to "Clear" questions while signed in. */
export const ALSO_IN_ACCOUNT = ' This also clears them in your account.'

export const SyncContext = createContext<SyncEngine | null>(null)

const OFF: SyncView = { status: 'off', user: null, conflict: null, message: '' }
const nothing = () => () => {}
const off = () => OFF

/** Sync's state for the page. With no Firebase project set up, it's always "off" and `enabled` is false. */
export function useSync() {
  const engine = useContext(SyncContext)
  const view = useSyncExternalStore(engine ? engine.subscribe : nothing, engine ? engine.view : off)
  return {
    ...view,
    enabled: engine !== null,
    /** Ticks are going to the account (or will, once back online). */
    signedIn: ['saving', 'saved', 'offline', 'error'].includes(view.status) && view.user !== null,
    signIn: () => void engine?.signIn(),
    signOut: () => void engine?.signOut(),
    choose: (c: 'account' | 'browser') => void engine?.choose(c),
    preload: () => engine?.preload(),
  }
}
