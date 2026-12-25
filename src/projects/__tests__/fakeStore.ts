import type { Picture, StoryStore } from '../store'

const copy = (p: Picture): Picture => ({ ...p, bytes: p.bytes.slice() })

/** My stories in an account kept in memory. Like the server: with no internet it refuses, it never answers "nothing there". */
export function fakeStore(stories: Record<string, unknown> = {}, pictures: Record<string, Picture> = {}) {
  const account = { stories: new Map(Object.entries(stories)), pictures: new Map(Object.entries(pictures)) }
  const calls: string[] = []
  const state = {
    offline: false,
    /** The account says no: the new rule isn't there yet */
    refused: false,
    /** No internet after this many saved pictures */
    dropAfter: Infinity,
    /** How many pictures are on their way at once, at most */
    most: 0,
  }
  let sending = 0
  const ask = async (what: string) => {
    calls.push(what)
    await Promise.resolve()
    if (state.offline) throw { code: 'unavailable' }
    if (state.refused) throw { code: 'permission-denied' }
  }
  const store: StoryStore = {
    all: async () => {
      await ask('all')
      return [...account.stories].map(([id, data]) => ({ id, data: structuredClone(data) }))
    },
    save: async (_uid, id, data) => {
      await ask(`save ${id}`)
      account.stories.set(id, structuredClone(data))
    },
    picture: async (_uid, id) => {
      await ask(`picture ${id}`)
      const p = account.pictures.get(id)
      return p ? copy(p) : null
    },
    savePicture: async (_uid, id, picture) => {
      state.most = Math.max(state.most, ++sending)
      try {
        await ask(`savePicture ${id}`)
        await new Promise((r) => setTimeout(r, 0))
        if (account.pictures.size >= state.dropAfter) state.offline = true
        if (state.offline) throw { code: 'unavailable' }
        account.pictures.set(id, copy(picture))
      } finally {
        sending--
      }
    },
  }
  return { store, account, calls, state }
}
