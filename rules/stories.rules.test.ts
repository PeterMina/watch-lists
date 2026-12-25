// The rules for the stories of my projects, and the site's own code for them, both against the Firestore emulator.

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  Bytes,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  type Firestore,
} from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createFirestoreStories } from '../src/projects/firestoreStore'
import type { Story } from '../src/projects/model'
import { createStories } from '../src/projects/stories'
import type { Picture } from '../src/projects/store'

const rules = readFileSync('firestore.rules', 'utf8')
const OWNER = /uid == '([^']+)'/.exec(rules)![1]
const PICTURE = '0123456789abcdef0123456789abcdef'

let env: RulesTestEnvironment

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-watch-lists', firestore: { rules } })
})
afterAll(() => env.cleanup())
beforeEach(() => env.clearFirestore())

const dbOf = (ctx: RulesTestContext) => ctx.firestore() as unknown as Firestore
const owner = () => dbOf(env.authenticatedContext(OWNER))
const others = () => [dbOf(env.authenticatedContext('someone-else')), dbOf(env.unauthenticatedContext())]
const story = (db: Firestore, id = 'shed', uid = OWNER) => doc(db, `users/${uid}/stories/${id}`)
const picture = (db: Firestore, id = PICTURE, uid = OWNER) => doc(db, `users/${uid}/storyPictures/${id}`)
const text = (rev = 1, data = '{"episodes":[]}') => ({ data, rev, updatedAt: serverTimestamp() })
const image = (size = 10, type = 'image/webp') => ({ type, bytes: Bytes.fromUint8Array(new Uint8Array(size)) })

describe('a story', () => {
  it('I write it, write it again as the next version, and read all of them', async () => {
    const db = owner()
    await assertSucceeds(setDoc(story(db), text()))
    await assertFails(setDoc(story(db), text(1)))
    await assertFails(setDoc(story(db), text(3)))
    await assertSucceeds(setDoc(story(db), text(2)))
    await assertFails(setDoc(story(db, 'boat'), text(2)))
    await assertSucceeds(getDocs(collection(db, `users/${OWNER}/stories`)))
  })

  it('has a plain name, three fields and at most 500,000 characters', async () => {
    const db = owner()
    await assertFails(setDoc(story(db, 'The Shed'), text()))
    await assertFails(setDoc(story(db, 'x'.repeat(41)), text()))
    await assertFails(setDoc(story(db), { ...text(), extra: 1 }))
    await assertFails(setDoc(story(db), { data: '{}', rev: 1 }))
    await assertFails(setDoc(story(db), text(1, 'x'.repeat(500_001))))
    await assertSucceeds(setDoc(story(db), text(1, 'x'.repeat(500_000))))
  })
})

describe('a picture', () => {
  it('I write it, write the same one again, and read it', async () => {
    const db = owner()
    await assertSucceeds(setDoc(picture(db), image()))
    await assertSucceeds(setDoc(picture(db), image()))
    await assertSucceeds(getDoc(picture(db)))
  })

  it('is one of four kinds, never empty, and at most 900,000 bytes', async () => {
    const db = owner()
    for (const type of ['image/webp', 'image/jpeg', 'image/png', 'video/mp4'])
      await assertSucceeds(setDoc(picture(db), image(900_000, type)))
    await assertFails(setDoc(picture(db), image(900_001)))
    await assertFails(setDoc(picture(db), image(0)))
    await assertFails(setDoc(picture(db), image(10, 'image/svg+xml')))
    await assertFails(setDoc(picture(db), image(10, 'text/html')))
    await assertFails(setDoc(picture(db), { ...image(), extra: 1 }))
    await assertFails(setDoc(picture(db), { type: 'image/webp', bytes: 'text' }))
    await assertFails(setDoc(picture(db, 'my-picture'), image()))
    await assertFails(setDoc(picture(db, PICTURE.toUpperCase()), image()))
  })

  it('is asked for one at a time, never all of them', async () => {
    await assertFails(getDocs(collection(owner(), `users/${OWNER}/storyPictures`)))
  })
})

it('nothing can be deleted', async () => {
  const db = owner()
  await setDoc(story(db), text())
  await setDoc(picture(db), image())
  await assertFails(deleteDoc(story(db)))
  await assertFails(deleteDoc(picture(db)))
})

it('nobody else can read or write them, or keep stories of their own, signed in or not', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(story(dbOf(ctx)), { data: '{}', rev: 1 })
    await setDoc(picture(dbOf(ctx)), image())
  })
  for (const db of others()) {
    await assertFails(getDoc(story(db)))
    await assertFails(getDocs(collection(db, `users/${OWNER}/stories`)))
    await assertFails(getDoc(picture(db)))
    await assertFails(setDoc(story(db), text(2)))
    await assertFails(setDoc(picture(db), image()))
    await assertFails(setDoc(story(db, 'shed', 'someone-else'), text()))
    await assertFails(setDoc(picture(db, PICTURE, 'someone-else'), image()))
    await assertFails(getDoc(story(db, 'shed', 'someone-else')))
  }
})

describe("the site's own code", () => {
  const store = (db = owner()) => createFirestoreStories(db, async () => {})

  it('saves a story twice and gets the newest one back', async () => {
    await store().save(OWNER, 'shed', { episodes: ['one'] })
    await store().save(OWNER, 'shed', { episodes: ['one', 'two'] })
    expect(await store().all(OWNER)).toEqual([{ id: 'shed', data: { episodes: ['one', 'two'] } }])
  })

  it('saves a picture twice and gets the same bytes back', async () => {
    const bytes = Uint8Array.from({ length: 870_000 }, (_, i) => i % 251)
    await store().savePicture(OWNER, PICTURE, { type: 'video/mp4', bytes })
    await store().savePicture(OWNER, PICTURE, { type: 'video/mp4', bytes })
    const back = await store().picture(OWNER, PICTURE)
    expect(back?.type).toBe('video/mp4')
    expect(Buffer.from(back!.bytes).equals(Buffer.from(bytes))).toBe(true)
    expect(await store().picture(OWNER, 'f'.repeat(32))).toBeNull()
  })

  it('loads a whole file as big as mine, and the same file again sends nothing', async () => {
    const id = (n: number) => n.toString(16).padStart(32, '0')
    const pictures = new Map<string, Picture>(
      Array.from({ length: 40 }, (_, n) => [id(n), { type: 'image/webp', bytes: new Uint8Array(32_000).fill(n) }]),
    )
    pictures.set(id(40), { type: 'video/mp4', bytes: new Uint8Array(871_000).fill(7) })
    const image = (n: number) => `<img data-picture="${id(n)}">`
    const story: Story = {
      id: 'site',
      episodes: Array.from({ length: 41 }, (_, n) => ({
        title: `Day ${n}`,
        when: '',
        day: '2026-12-01',
        html: 'x'.repeat(3400) + image(n),
      })),
    }
    const first = createStories(store(), OWNER)
    await first.add({ stories: [story], pictures }, () => {})
    // as after a reload
    const mine = createStories(store(), OWNER)
    expect(await mine.all()).toEqual([story])
    expect(await mine.plan({ stories: [story], pictures })).toEqual({
      stories: [{ id: 'site', before: 41, after: 41, same: true }],
      send: 0,
      missing: 0,
    })
    expect(await mine.picture(id(40))).toMatch(/^blob:/)
    mine.close()
  })

  it('fails for somebody else, and says it was refused', async () => {
    const theirs = store(others()[0])
    await assertFails(theirs.all(OWNER))
    await assertFails(theirs.save(OWNER, 'shed', {}))
    await assertFails(theirs.savePicture(OWNER, PICTURE, { type: 'image/webp', bytes: new Uint8Array(1) }))
  })
})
