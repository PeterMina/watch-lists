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
  serverTimestamp,
  setDoc,
  type Firestore,
} from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const rules = readFileSync('firestore.rules', 'utf8')
/** The owner's uid, as written in the rules (a placeholder until the first sign-in). */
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
const good = (data = '{"watched":{}}') => ({ data, updatedAt: serverTimestamp() })

describe('the owner', () => {
  it('owner reads and writes own lists', async () => {
    const db = owner()
    await assertSucceeds(setDoc(list(db, OWNER), good()))
    await assertSucceeds(setDoc(list(db, OWNER, 'english-log-v1'), good('{"entries":[]}')))
    await assertSucceeds(getDoc(list(db, OWNER)))
    await assertSucceeds(getDocs(lists(db, OWNER)))
  })

  it("owner can't write an unknown list", async () => {
    await assertFails(setDoc(list(owner(), OWNER, 'something-else'), good()))
  })

  it("owner can't add other fields, or leave one out", async () => {
    await assertFails(setDoc(list(owner(), OWNER), { ...good(), extra: 1 }))
    await assertFails(setDoc(list(owner(), OWNER), { data: '{}' }))
    await assertFails(setDoc(list(owner(), OWNER), { data: { watched: {} }, updatedAt: serverTimestamp() }))
  })

  it("owner can't set the time to anything but the server's", async () => {
    await assertFails(setDoc(list(owner(), OWNER), { data: '{}', updatedAt: new Date('2020-01-01') }))
  })

  it("owner can't write more than 200,000 characters", async () => {
    await assertSucceeds(setDoc(list(owner(), OWNER), good('x'.repeat(200000))))
    await assertFails(setDoc(list(owner(), OWNER), good('x'.repeat(200001))))
  })

  it("owner can't delete", async () => {
    await assertSucceeds(setDoc(list(owner(), OWNER), good()))
    await assertFails(deleteDoc(list(owner(), OWNER)))
  })
})

describe('everyone else', () => {
  it("another signed-in user can't read or write the owner's lists, or their own", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(list(dbOf(ctx), OWNER), { data: '{}' }))
    const db = stranger()
    await assertFails(getDoc(list(db, OWNER)))
    await assertFails(setDoc(list(db, OWNER), good()))
    await assertFails(setDoc(list(db, 'someone-else'), good()))
    await assertFails(getDoc(list(db, 'someone-else')))
  })

  it("signed-out can't read", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(list(dbOf(ctx), OWNER), { data: '{}' }))
    const db = dbOf(env.unauthenticatedContext())
    await assertFails(getDoc(list(db, OWNER)))
    await assertFails(getDocs(lists(db, OWNER)))
  })
})
