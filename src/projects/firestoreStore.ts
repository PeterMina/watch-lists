// My stories in Firestore, apart from the lists: the lists are listened to all the time, and these are big.
//   users/{uid}/stories/{id}         { data: the story as JSON text, rev: 1, 2, 3…, updatedAt }
//   users/{uid}/storyPictures/{id}   { type, bytes }

import {
  Bytes,
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  runTransaction,
  serverTimestamp,
  type Firestore,
} from 'firebase/firestore'
import { fromText } from '../shared/fromText'
import type { Picture, PictureType, StoryStore } from './store'

/** `renew`: makes sure the sign-in is still good, before anything is asked. See update() in firebaseCloud.ts. */
export function createFirestoreStories(db: Firestore, renew: () => Promise<unknown>): StoryStore {
  const stories = (uid: string) => collection(db, 'users', uid, 'stories')
  const pictureAt = (uid: string, id: string) => doc(db, 'users', uid, 'storyPictures', id)
  return {
    all: async (uid) => {
      await renew()
      const snap = await getDocsFromServer(stories(uid))
      return snap.docs.map((d) => ({ id: d.id, data: fromText(d.data().data) }))
    },
    save: async (uid, id, data) => {
      await renew()
      await runTransaction(db, async (tx) => {
        const ref = doc(stories(uid), id)
        const snap = await tx.get(ref)
        const rev = ((snap.data()?.rev as number | undefined) ?? 0) + 1
        tx.set(ref, { data: JSON.stringify(data), rev, updatedAt: serverTimestamp() })
      })
    },
    picture: async (uid, id) => {
      await renew()
      const d = (await getDocFromServer(pictureAt(uid, id))).data()
      return d ? { type: d.type as PictureType, bytes: (d.bytes as Bytes).toUint8Array() as Picture['bytes'] } : null
    },
    // in a transaction too: with no internet it fails, where a plain write would wait for ever
    savePicture: async (uid, id, { type, bytes }) => {
      await renew()
      await runTransaction(db, async (tx) => {
        tx.set(pictureAt(uid, id), { type, bytes: Bytes.fromUint8Array(bytes) })
      })
    },
  }
}
