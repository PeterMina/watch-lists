import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  type Firestore,
} from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const rules = readFileSync('firestore.rules', 'utf8')
/** The owner's uid, as written in the rules. */
const OWNER = /uid == '([^']+)'/.exec(rules)![1]

let env: RulesTestEnvironment

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-watch-lists', firestore: { rules } })
})
afterAll(() => env.cleanup())
beforeEach(() => env.clearFirestore())

/** The test contexts hand back the older Firestore object; the modern functions accept it, as Firebase's docs show. */
const dbOf = (ctx: RulesTestContext) => ctx.firestore() as unknown as Firestore
const owner = () => dbOf(env.authenticatedContext(OWNER))
const stranger = () => dbOf(env.authenticatedContext('someone-else'))
const list = (db: Firestore, uid: string, key = 'conan-pace-v1') => doc(db, `users/${uid}/lists/${key}`)
const lists = (db: Firestore, uid: string) => collection(db, `users/${uid}/lists`)
const good = (rev = 1, data = '{"watched":{}}') => ({ data, rev, updatedAt: serverTimestamp() })

describe('the owner', () => {
  it('owner reads and writes own lists', async () => {
    const db = owner()
    await assertSucceeds(setDoc(list(db, OWNER), good()))
    await assertSucceeds(setDoc(list(db, OWNER, 'english-lessons-v1'), good(1, '{"watched":[],"last":""}')))
    await assertSucceeds(setDoc(list(db, OWNER, 'english-log-v1'), good(1, '{"entries":[]}')))
    await assertSucceeds(setDoc(list(db, OWNER, 'bootdev-log-v1'), good(1, '{"watched":[]}')))
    await assertSucceeds(setDoc(list(db, OWNER, 'brilliant-log-v1'), good(1, '{"watched":[],"last":""}')))
    await assertSucceeds(setDoc(list(db, OWNER, 'deepstash-log-v1'), good(1, '{"finished":[]}')))
    await assertSucceeds(setDoc(list(db, OWNER, 'my-courses-v1'), good(1, '{"lessons":{}}')))
    await assertSucceeds(setDoc(list(db, OWNER, 'elnaharda-v1'), good(1, '{"watched":[]}')))
    await assertSucceeds(setDoc(list(db, OWNER, 'holy-bible-v1'), good(1, '{"watched":[],"last":""}')))
    await assertSucceeds(setDoc(list(db, OWNER, 'kholysthenics-v1'), good(1, '{"at":"","sessions":[]}')))
    await assertSucceeds(setDoc(list(db, OWNER, 'kholysthenics-log-v1'), good(1, '{"sessions":[]}')))
    await assertSucceeds(setDoc(list(db, OWNER, 'streak-v1'), good(1, '{"days":[]}')))
    await assertSucceeds(getDoc(list(db, OWNER)))
    await assertSucceeds(getDocs(lists(db, OWNER)))
  })

  it('a write in a transaction, the way the site does it, works', async () => {
    const db = owner()
    for (let i = 0; i < 2; i++) {
      await assertSucceeds(
        runTransaction(db, async (tx) => {
          const ref = list(db, OWNER)
          const snap = await tx.get(ref)
          const rev = ((snap.data()?.rev as number | undefined) ?? 0) + 1
          tx.set(ref, good(rev))
        }),
      )
    }
  })

  it('a new list starts at rev 1, and each write is the next rev', async () => {
    const db = owner()
    await assertFails(setDoc(list(db, OWNER), good(2)))
    await assertSucceeds(setDoc(list(db, OWNER), good(1)))
    await assertFails(setDoc(list(db, OWNER), good(1)))
    await assertFails(setDoc(list(db, OWNER), good(3)))
    await assertSucceeds(setDoc(list(db, OWNER), good(2)))
  })

  it('rev must be a whole number', async () => {
    await assertFails(setDoc(list(owner(), OWNER), { ...good(), rev: '1' }))
    await assertFails(setDoc(list(owner(), OWNER), { ...good(), rev: 1.5 }))
  })

  it("owner can't write an unknown list", async () => {
    await assertFails(setDoc(list(owner(), OWNER, 'something-else'), good()))
  })

  it("owner can't add other fields, or leave one out", async () => {
    await assertFails(setDoc(list(owner(), OWNER), { ...good(), extra: 1 }))
    await assertFails(setDoc(list(owner(), OWNER), { data: '{}', rev: 1 }))
    await assertFails(setDoc(list(owner(), OWNER), { data: '{}', updatedAt: serverTimestamp() }))
    await assertFails(setDoc(list(owner(), OWNER), { data: { watched: {} }, rev: 1, updatedAt: serverTimestamp() }))
  })

  it("owner can't set the time to anything but the server's", async () => {
    await assertFails(setDoc(list(owner(), OWNER), { data: '{}', rev: 1, updatedAt: new Date('2020-01-01') }))
  })

  it("owner can't write more than 200,000 characters", async () => {
    await assertSucceeds(setDoc(list(owner(), OWNER), good(1, 'x'.repeat(200000))))
    await assertFails(setDoc(list(owner(), OWNER), good(2, 'x'.repeat(200001))))
  })

  it("owner can't delete", async () => {
    await assertSucceeds(setDoc(list(owner(), OWNER), good()))
    await assertFails(deleteDoc(list(owner(), OWNER)))
  })
})

describe('everyone else', () => {
  it("another signed-in user can't read or write the owner's lists, or their own", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(list(dbOf(ctx), OWNER), { data: '{}', rev: 1 }))
    const db = stranger()
    await assertFails(getDoc(list(db, OWNER)))
    await assertFails(getDoc(list(db, OWNER, 'my-courses-v1')))
    await assertFails(setDoc(list(db, OWNER), good(2)))
    await assertFails(setDoc(list(db, 'someone-else'), good()))
    await assertFails(getDoc(list(db, 'someone-else')))
  })

  it("signed-out can't read", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(list(dbOf(ctx), OWNER), { data: '{}', rev: 1 }))
    const db = dbOf(env.unauthenticatedContext())
    await assertFails(getDoc(list(db, OWNER)))
    await assertFails(getDocs(lists(db, OWNER)))
  })
})
