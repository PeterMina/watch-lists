import { useSync } from './context'
import './sync.css'

/** The small link in the home page footer. It only shows when a Firebase project is set up. */
export function SignInLink() {
  const sync = useSync()
  if (!sync.enabled || sync.user) return null
  const busy = sync.status === 'starting'
  return (
    <span className="sign-in">
      <button
        type="button"
        className="sync-link"
        disabled={busy}
        onClick={sync.signIn}
        onFocus={sync.preload}
        onPointerEnter={sync.preload}
        onTouchStart={sync.preload}
      >
        {busy ? sync.message || 'Signing in…' : 'Sign in with Google to keep my ticks on every device'}
      </button>
      {!busy && sync.message && (
        <span className={`sign-in-msg ${sync.status}`} role="status">
          {sync.message}
        </span>
      )}
    </span>
  )
}
