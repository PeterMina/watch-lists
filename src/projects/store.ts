// What my stories need from the account. The Firebase version is in firestoreStore.ts;
// tests use one kept in memory (__tests__/fakeStore.ts).

export const PICTURE_TYPES = ['image/webp', 'image/jpeg', 'image/png', 'video/mp4'] as const
export type PictureType = (typeof PICTURE_TYPES)[number]

export interface Picture {
  type: PictureType
  bytes: Uint8Array<ArrayBuffer>
}

/** The same limits as in firestore.rules. */
export const STORY_ID = /^[a-z0-9-]{1,40}$/
export const PICTURE_ID = /^[0-9a-f]{32}$/
export const MAX_STORY = 500_000
export const MAX_PICTURE = 900_000

export interface StoryStore {
  /** Every story, from the server: never a copy, or an empty answer, from this device. Fails when it can't be reached. */
  all(uid: string): Promise<{ id: string; data: unknown }[]>
  /** Writes a story over the one that's there. */
  save(uid: string, id: string, data: unknown): Promise<void>
  /** One picture, or null when the account doesn't have it. */
  picture(uid: string, id: string): Promise<Picture | null>
  /** Writes a picture. Its id comes from what's in it, so writing it again changes nothing. */
  savePicture(uid: string, id: string, picture: Picture): Promise<void>
}
