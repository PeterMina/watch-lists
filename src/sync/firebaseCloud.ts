// The account, in Firebase: Google sign-in, and one Firestore document per list at
// users/{uid}/lists/{list key}, holding the list as JSON text. Loaded only when needed.

import { initializeApp, type FirebaseOptions } from 'firebase/app'
import { deleteUser, getAuth, GoogleAuthProvider, signInWithPopup, signOut, type User } from 'firebase/auth'
import { collection, doc, getDocs, getFirestore, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import type { Cloud, CloudUser } from './cloud'
import { isListKey } from './lists'
import type { Snapshot } from './plan'

const toUser = (u: User): CloudUser => ({ uid: u.uid, name: u.displayName || u.email || 'Signed in' })

const fromText = (text: unknown): unknown => {
  try {
    return typeof text === 'string' ? JSON.parse(text) : null
  } catch {
    return null
  }
}

export function createFirebaseCloud(options: FirebaseOptions): Cloud {
  const app = initializeApp(options)
  const auth = getAuth(app)
  const db = getFirestore(app)
  const lists = (uid: string) => collection(db, 'users', uid, 'lists')

  return {
    currentUser: async () => {
      await auth.authStateReady()
      return auth.currentUser ? toUser(auth.currentUser) : null
    },
    signIn: async () => toUser((await signInWithPopup(auth, new GoogleAuthProvider())).user),
    signOut: () => signOut(auth),
    deleteUser: async () => {
      if (auth.currentUser) await deleteUser(auth.currentUser)
    },
    readAll: async (uid) => {
      const out: Snapshot = {}
      ;(await getDocs(lists(uid))).forEach((d) => {
        if (isListKey(d.id)) out[d.id] = fromText(d.data().data)
      })
      return out
    },
    write: (uid, key, data) =>
      setDoc(doc(lists(uid), key), { data: JSON.stringify(data), updatedAt: serverTimestamp() }),
    watch: (uid, onChange, onError) =>
      onSnapshot(
        lists(uid),
        (snap) => {
          for (const change of snap.docChanges()) {
            const d = change.doc
            // our own writes come back first as "pending": the engine already has them
            if (change.type === 'removed' || d.metadata.hasPendingWrites || !isListKey(d.id)) continue
            onChange(d.id, fromText(d.data().data))
          }
        },
        onError,
      ),
  }
}
