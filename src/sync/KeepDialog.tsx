import { useEffect, useRef } from 'react'
import { useSync } from './context'
import { SYNCED } from './lists'
import type { Snapshot } from './plan'
import './sync.css'

/** Asked once, on the first sign-in on a device whose ticks differ from the account's. */
export function KeepDialog() {
  const sync = useSync()
  const first = useRef<HTMLButtonElement>(null)
  const conflict = sync.status === 'ask' ? sync.conflict : null

  useEffect(() => {
    if (conflict) first.current?.focus()
  }, [conflict])

  if (!conflict) return null
  const counts = (side: Snapshot) =>
    conflict.keys.map((k) => `${SYNCED[k].name}: ${SYNCED[k].countText(SYNCED[k].count(side[k]))}`).join(', ')

  return (
    <div className="keep-wrap">
      <div className="keep" role="dialog" aria-modal="true" aria-labelledby="keep-title" aria-describedby="keep-why">
        <h2 id="keep-title">Which ticks should I keep?</h2>
        <p id="keep-why">Your account already has ticks from another device, and this browser has different ones.</p>
        <button ref={first} type="button" className="pick" onClick={() => sync.choose('account')}>
          <b>Keep my account's ticks</b>
          <span>{counts(conflict.account)}</span>
        </button>
        <button type="button" className="pick" onClick={() => sync.choose('browser')}>
          <b>Use this browser's ticks</b>
          <span>{counts(conflict.browser)}</span>
        </button>
        <p className="note">The set you don't keep is downloaded as a file first, so you can load it back later.</p>
        <button type="button" className="sync-link" onClick={sync.signOut}>
          Not now, sign out
        </button>
      </div>
    </div>
  )
}
