import { useEffect, type ReactNode } from 'react'
import { syncConfig } from './config'
import { SyncContext } from './context'
import { createSyncEngine, type SyncEngine } from './engine'
import { KeepDialog } from './KeepDialog'

let appEngine: SyncEngine | null | undefined

/** One engine for the whole site, made only when a Firebase project is set up. */
function getAppEngine(): SyncEngine | null {
  if (appEngine === undefined) {
    const cfg = syncConfig
    appEngine = cfg
      ? createSyncEngine({
          ownerUid: cfg.ownerUid,
          loadCloud: () => import('./firebaseCloud').then((m) => m.createFirebaseCloud(cfg.firebase)),
        })
      : null
  }
  return appEngine
}

/** Gives every page sync's state. Tests pass their own engine (or null for none). */
export function SyncProvider({ engine, children }: { engine?: SyncEngine | null; children: ReactNode }) {
  const e = engine === undefined ? getAppEngine() : engine
  useEffect(() => {
    void e?.start()
  }, [e])
  return (
    <SyncContext value={e}>
      {children}
      <KeepDialog />
    </SyncContext>
  )
}
