// The Firebase project for "Sign in with Google". It comes from the build's environment
// (.env.local on this Mac, repo variables on GitHub), never from a file in the repo.
// Without it, nothing about sync shows: the site works exactly as before.

import type { FirebaseOptions } from 'firebase/app'

const env = import.meta.env

const firebase = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

const complete = Object.values(firebase).every((v) => typeof v === 'string' && v.length > 0)

export const syncConfig: { firebase: FirebaseOptions; ownerUid: string | null } | null = complete
  ? { firebase: firebase as FirebaseOptions, ownerUid: (env.VITE_OWNER_UID as string | undefined) || null }
  : null
