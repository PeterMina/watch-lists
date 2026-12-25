// My stories while the page is open: what the account gave, the pictures I've seen, and loading new ones from a file.
// All of it is gone the moment I sign out.

import { plural } from '../shared/format'
import type { SyncEngine } from '../sync/engine'
import { parseStory, picturesOf, type Story } from './model'
import type { StoryStore } from './store'
import { toStore, type StoryFile } from './storyFile'

/** What loading a file would do. */
export interface Plan {
  stories: {
    id: string
    /** Episodes in my account now, 0 when the story isn't there */
    before: number
    after: number
    /** Exactly what the account has */
    same: boolean
  }[]
  /** How many pictures would be sent */
  send: number
  /** Pictures a story needs that are neither in the file nor in my account */
  missing: number
}

export interface Sending {
  done: number
  total: number
}

export interface Stories {
  /** Every story in my account, asked for once. A failure isn't remembered: the next time asks again. */
  all(): Promise<Story[]>
  /** The address of a picture, for an <img>. */
  picture(id: string): Promise<string>
  plan(file: StoryFile): Promise<Plan>
  /**
   * Puts a file in my account: a story's new pictures first, then its text. So no story ever points to a picture
   * that isn't there, and after a lost connection the same file goes on with the story it was at.
   */
  add(file: StoryFile, onStep: (done: number, total: number) => void): Promise<void>
  /** How far a load is that's going on now. It goes on when I leave the page. */
  sending(): Sending | null
  /** Tells when `sending` changes, and when what's in the account may have changed. */
  subscribe(fn: () => void): () => void
  close(): void
}

/** Pictures on their way at the same time */
const AT_ONCE = 4

export function createStories(store: StoryStore, uid: string): Stories {
  let closed = false
  let asked: Promise<Story[]> | null = null
  const pictures = new Map<string, Promise<string>>()
  const addresses: string[] = []
  let sending: Sending | null = null
  const listeners = new Set<() => void>()
  const tell = () => listeners.forEach((fn) => fn())

  /** An answer that comes after I signed out is thrown away. */
  async function whileOpen<T>(answer: Promise<T>): Promise<T> {
    const got = await answer
    if (closed) throw new Error('closed')
    return got
  }

  function all() {
    if (closed) return Promise.reject(new Error('closed'))
    if (!asked) {
      const mine = whileOpen(store.all(uid)).then((found) =>
        found.map((s) => parseStory(s.id, s.data)).filter((s) => s !== null),
      )
      asked = mine
      mine.catch(() => {
        if (asked === mine) asked = null
      })
    }
    return asked
  }

  function picture(id: string) {
    if (closed) return Promise.reject(new Error('closed'))
    const seen = pictures.get(id)
    if (seen) return seen
    const mine = whileOpen(store.picture(uid, id)).then((p) => {
      if (!p) throw new Error('not in the account')
      const address = URL.createObjectURL(new Blob([p.bytes], { type: p.type }))
      addresses.push(address)
      return address
    })
    pictures.set(id, mine)
    mine.catch(() => pictures.delete(id))
    return mine
  }

  /** For each story: what the account has of it, and the pictures that still have to go. */
  async function compare(file: StoryFile) {
    const mine = await all()
    const there = new Set(mine.flatMap(picturesOf))
    const missing = new Set<string>()
    const steps = file.stories.map((story) => {
      const now = mine.find((s) => s.id === story.id)
      const send = picturesOf(story).filter((id) => !there.has(id))
      for (const id of send) {
        if (!file.pictures.has(id)) missing.add(id)
        there.add(id) // the story before this one brings it
      }
      return { story, now, send, same: JSON.stringify(now) === JSON.stringify(story) }
    })
    return { steps, missing: missing.size, total: steps.reduce((n, s) => n + s.send.length, 0) }
  }

  return {
    all,
    picture,
    sending: () => sending,
    subscribe: (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    plan: async (file) => {
      asked = null // the account as it is now: another tab may have loaded a newer file
      const { steps, missing, total } = await compare(file).finally(tell)
      return {
        stories: steps.map(({ story, now, same }) => ({
          id: story.id,
          before: now?.episodes.length ?? 0,
          after: story.episodes.length,
          same,
        })),
        send: total,
        missing,
      }
    },
    add: async (file, onStep) => {
      const { steps, missing, total } = await compare(file)
      if (missing) throw new Error(`${plural(missing, 'picture')} are missing`)
      let done = 0
      const step = () => {
        sending = { done, total }
        tell()
        onStep(done, total)
      }
      step()
      try {
        for (const { story, send, same } of steps) {
          const waiting = [...send]
          let failed = false
          const sendSome = async () => {
            for (let id = waiting.shift(); id && !failed; id = waiting.shift()) {
              await whileOpen(store.savePicture(uid, id, file.pictures.get(id)!))
              done++
              step()
            }
          }
          const senders = Array.from({ length: AT_ONCE }, () =>
            sendSome().catch((e: unknown) => {
              failed = true
              throw e
            }),
          )
          await Promise.all(senders).finally(() => Promise.allSettled(senders))
          if (!same) await whileOpen(store.save(uid, story.id, toStore(story)))
        }
      } finally {
        asked = null // also after half a load: what's in the account has changed
        sending = null
        tell()
      }
    },
    close: () => {
      closed = true
      asked = null
      pictures.clear()
      addresses.splice(0).forEach((address) => URL.revokeObjectURL(address))
    },
  }
}

const opened = new WeakMap<SyncEngine, () => Stories | null>()

/** My stories, while I'm signed in. The same object until I sign out; then it's closed, whichever page is open. */
export function storiesOf(engine: SyncEngine): Stories | null {
  let get = opened.get(engine)
  if (!get) {
    let account = engine.account()
    let stories = account && createStories(account.cloud.stories, account.uid)
    const follow = () => {
      const now = engine.account()
      if (now === account) return
      stories?.close()
      account = now
      stories = now && createStories(now.cloud.stories, now.uid)
    }
    engine.subscribe(follow)
    get = () => {
      follow()
      return stories
    }
    opened.set(engine, get)
  }
  return get()
}
