// The Firebase project for "Sign in with Google". It comes from the build's environment
// (.env.local on this Mac, repo variables on GitHub), never from a file in the repo.
// Without it, nothing about sync shows: the site works exactly as before.

import type { FirebaseOptions } from 'firebase/app'

export interface SyncConfig {
  firebase: FirebaseOptions
  ownerUid: string | null
}

/** Spaces or a new line pasted around a value are dropped: a wrong owner id must never look like someone else. */
const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

export function readSyncConfig(env: Record<string, unknown>): SyncConfig | null {
  const firebase = {
    apiKey: clean(env.VITE_FIREBASE_API_KEY),
    authDomain: clean(env.VITE_FIREBASE_AUTH_DOMAIN),
    projectId: clean(env.VITE_FIREBASE_PROJECT_ID),
    appId: clean(env.VITE_FIREBASE_APP_ID),
  }
  if (!Object.values(firebase).every(Boolean)) return null
  return { firebase, ownerUid: clean(env.VITE_OWNER_UID) || null }
}

export const syncConfig = readSyncConfig(import.meta.env)
