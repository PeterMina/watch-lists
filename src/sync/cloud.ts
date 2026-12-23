// What the sync engine needs from the account. The Firebase version is in firebaseCloud.ts;
// tests use one kept in memory.

import type { ListKey } from './lists'
import type { Snapshot } from './plan'

export interface CloudUser {
  uid: string
  name: string
}

export interface Cloud {
  /** Who is signed in on this device, once the sign-in service has looked. */
  currentUser(): Promise<CloudUser | null>
  /** Opens Google's sign-in window. */
  signIn(): Promise<CloudUser>
  signOut(): Promise<void>
  /** Removes the account that just signed in (used for anyone who isn't Peter). */
  deleteUser(): Promise<void>
  readAll(uid: string): Promise<Snapshot>
  write(uid: string, key: ListKey, data: unknown): Promise<void>
  /** Calls `onChange` when a list changes on another device. Returns a function that stops it. */
  watch(uid: string, onChange: (key: ListKey, data: unknown) => void, onError: (e: unknown) => void): () => void
}

/** The code on a Firebase error, like "auth/popup-blocked", or "". */
export const errorCode = (e: unknown): string =>
  e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : ''
