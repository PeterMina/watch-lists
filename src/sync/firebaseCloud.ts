// The account, in Firebase: Google sign-in, and one Firestore document per list at
// users/{uid}/lists/{list key}: { data: the list as JSON text, rev: 1, 2, 3…, updatedAt }.
// My stories are kept apart from them: see projects/firestoreStore.ts.
// Every read that decides anything comes from the server, never from a copy on this device.
// Loaded only when needed.

import { initializeApp, type FirebaseOptions } from 'firebase/app'
import {
  deleteUser,
  getAdditionalUserInfo,
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth'
import {
  collection,
  doc,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  type DocumentData,
} from 'firebase/firestore'
import { createFirestoreStories } from '../projects/firestoreStore'
import { fromText } from '../shared/fromText'
import type { Cloud, CloudUser, Stored } from './cloud'
import { isListKey } from './lists'

const toUser = (u: User): CloudUser => ({ uid: u.uid, name: u.displayName || u.email || 'Signed in' })

const toStored = (d: DocumentData): Stored => ({
  rev: Number.isInteger(d.rev) ? (d.rev as number) : 0,
  data: fromText(d.data),
})

export function createFirebaseCloud(options: FirebaseOptions): Cloud {
  const app = initializeApp(options)
  const auth = getAuth(app)
  const db = getFirestore(app)
  const lists = (uid: string) => collection(db, 'users', uid, 'lists')
  // When a transaction finds it can't renew an old sign-in (the gym, one bar of signal), Firestore takes it
  // for a bug in itself and does nothing more until the page is reloaded. So this comes first, on its own.
  const renew = async () => auth.currentUser?.getIdToken()

  return {
    currentUser: async () => {
      await auth.authStateReady()
      return auth.currentUser ? toUser(auth.currentUser) : null
    },
    signIn: async () => {
      const cred = await signInWithPopup(auth, new GoogleAuthProvider())
      return { user: toUser(cred.user), isNew: getAdditionalUserInfo(cred)?.isNewUser === true }
    },
    signOut: () => signOut(auth),
    deleteUser: async () => {
      if (auth.currentUser) await deleteUser(auth.currentUser)
    },
    // A transaction always reads from the server, and fails (instead of guessing) when it can't.
    update: async (uid, key, next) => {
      await renew()
      return runTransaction(db, async (tx) => {
        const ref = doc(lists(uid), key)
        const snap = await tx.get(ref)
        const current = snap.exists() ? toStored(snap.data()) : undefined
        const value = next(current)
        if (value === undefined) return current
        const rev = (current?.rev ?? 0) + 1
        tx.set(ref, { data: JSON.stringify(value), rev, updatedAt: serverTimestamp() })
        return { rev, data: value }
      })
    },
    watch: (uid, onChange, onError) =>
      onSnapshot(
        lists(uid),
        { includeMetadataChanges: true },
        (snap) => {
          if (snap.metadata.fromCache) return // only what the server confirmed
          snap.forEach((d) => {
            if (isListKey(d.id) && !d.metadata.hasPendingWrites) onChange(d.id, toStored(d.data()))
          })
        },
        onError,
      ),
    stories: createFirestoreStories(db, renew),
  }
}
