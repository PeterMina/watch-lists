// What the sync engine needs from the account. The Firebase version is in firebaseCloud.ts;
// tests use one kept in memory.

import type { StoryStore } from '../projects/store'
import type { ListKey } from './lists'

export interface CloudUser {
  uid: string
  name: string
}

/** A list as the account keeps it. `rev` goes up by one with every write, so old copies can be told apart. */
export interface Stored {
  rev: number
  data: unknown
}

export interface Cloud {
  /** Who is signed in on this device, once the sign-in service has looked. */
  currentUser(): Promise<CloudUser | null>
  /** Opens Google's sign-in window. `isNew`: this sign-in made the account. */
  signIn(): Promise<{ user: CloudUser; isNew: boolean }>
  signOut(): Promise<void>
  /** Removes the account that just signed in (used for a new account that isn't Peter's). */
  deleteUser(): Promise<void>
  /**
   * Reads one list from the server (never from a copy kept on this device) and, if `next` gives a
   * value, writes it as the next rev, in one go. If another device writes in between, it starts
   * again, so `next` can be called more than once. Gives what the account has afterwards.
   */
  update(uid: string, key: ListKey, next: (current: Stored | undefined) => unknown): Promise<Stored | undefined>
  /** Calls `onChange` with a list each time the server confirms a change to it. Returns a function that stops it. */
  watch(uid: string, onChange: (key: ListKey, stored: Stored) => void, onError: (e: unknown) => void): () => void
  /** The stories of my projects. They aren't lists: nothing here keeps them in step, the Projects page asks for them. */
  stories: StoryStore
}

/** The code on a Firebase error, like "auth/popup-blocked", or "". */
export const errorCode = (e: unknown): string =>
  e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : ''
