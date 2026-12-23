import { useSync } from './context'
import './sync.css'

/** Under the menu on each list: did the last tick reach the account? Only when signed in. */
export function SyncLine() {
  const sync = useSync()
  if (!(sync.signedIn || sync.status === 'starting') || !sync.message) return null
  return (
    <p className={`sync-line ${sync.status}`} role="status">
      {sync.message}
    </p>
  )
}
