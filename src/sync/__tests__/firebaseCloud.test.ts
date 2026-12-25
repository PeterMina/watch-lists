// The thin layer over Firebase, with Firebase itself made up: only the order of things is tested here.

import { getAuth } from 'firebase/auth'
import { getDocFromServer, getDocsFromServer, runTransaction } from 'firebase/firestore'
import { beforeEach, expect, it, vi } from 'vitest'
import { createFirebaseCloud } from '../firebaseCloud'

vi.mock('firebase/app', () => ({ initializeApp: () => ({}) }))
vi.mock('firebase/auth', () => ({ getAuth: vi.fn() }))
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDocFromServer: vi.fn(),
  getDocsFromServer: vi.fn(),
  getFirestore: () => ({}),
  runTransaction: vi.fn(),
}))

const signedIn = (getIdToken: () => Promise<string>) =>
  vi.mocked(getAuth).mockReturnValue({ currentUser: { getIdToken } } as unknown as ReturnType<typeof getAuth>)

beforeEach(() => vi.mocked(runTransaction).mockReset().mockResolvedValue({ rev: 1, data: {} }))

it('a sign-in it cannot renew, with a dead signal: Firestore is not asked at all', async () => {
  const dead = Object.assign(new Error('no network'), { code: 'auth/network-request-failed' })
  signedIn(() => Promise.reject(dead))
  await expect(createFirebaseCloud({}).update('me', 'marvel-pace-v1', () => ({}))).rejects.toBe(dead)
  expect(runTransaction).not.toHaveBeenCalled()
})

it('a sign-in it cannot renew: my stories do not ask Firestore either', async () => {
  const dead = Object.assign(new Error('no network'), { code: 'auth/network-request-failed' })
  signedIn(() => Promise.reject(dead))
  const { stories } = createFirebaseCloud({})
  const picture = { type: 'image/webp', bytes: new Uint8Array(1) } as const
  await expect(stories.all('me')).rejects.toBe(dead)
  await expect(stories.save('me', 'shed', {})).rejects.toBe(dead)
  await expect(stories.picture('me', '0'.repeat(32))).rejects.toBe(dead)
  await expect(stories.savePicture('me', '0'.repeat(32), picture)).rejects.toBe(dead)
  for (const ask of [getDocsFromServer, getDocFromServer, runTransaction]) expect(ask).not.toHaveBeenCalled()
})

it('a good sign-in: it saves', async () => {
  signedIn(async () => 'token')
  expect(await createFirebaseCloud({}).update('me', 'marvel-pace-v1', () => ({}))).toEqual({ rev: 1, data: {} })
})
