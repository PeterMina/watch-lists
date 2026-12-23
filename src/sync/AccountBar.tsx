import { useSync } from './context'
import './sync.css'

/** Top of the home page when signed in: who, whether the last change reached the account, and Sign out. */
export function AccountBar() {
  const sync = useSync()
  if (!sync.user) return null
  return (
    <div className="account-bar">
      <span className="who">
        <i aria-hidden="true">{sync.user.name.slice(0, 1).toUpperCase()}</i>
        {sync.user.name}
      </span>
      {sync.message && (
        <span className={`state ${sync.status}`} role="status">
          {sync.message}
        </span>
      )}
      <button type="button" className="sync-link" onClick={sync.signOut}>
        Sign out
      </button>
    </div>
  )
}
