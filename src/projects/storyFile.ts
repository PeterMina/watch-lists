// The stories file: my stories and their pictures, made by a small tool on my own computer. It's never in this repo.

import { parseStory, type Story } from './model'
import { isOpen } from './projects'
import { MAX_PICTURE, MAX_STORY, PICTURE_ID, PICTURE_TYPES, type Picture, type PictureType } from './store'

export interface StoryFile {
  stories: Story[]
  pictures: Map<string, Picture>
}

/** What the account keeps of a story: everything but its id, which is its address. */
export const toStore = ({ card, episodes }: Story) => (card ? { card, episodes } : { episodes })

const no = (message: string) => ({ ok: false as const, message })
const NOT_ONE = no("That isn't a stories file. Nothing changed.")

function readPicture(id: string, raw: unknown): Picture | null {
  const { type, data } = (raw ?? {}) as Record<string, unknown>
  if (!PICTURE_ID.test(id) || !PICTURE_TYPES.includes(type as PictureType) || typeof data !== 'string') return null
  try {
    const text = atob(data)
    if (!text || text.length > MAX_PICTURE) return null
    const bytes = new Uint8Array(text.length)
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
    return { type: type as PictureType, bytes }
  } catch {
    return null
  }
}

export function readStoryFile(text: string): { ok: false; message: string } | { ok: true; file: StoryFile } {
  let raw: Record<string, unknown> | null
  try {
    raw = JSON.parse(text)
  } catch {
    return NOT_ONE
  }
  if (raw?.app !== 'watch-lists' || raw.kind !== 'stories' || !Array.isArray(raw.stories) || !raw.stories.length)
    return NOT_ONE
  if (raw.version !== 1) return no('This file is newer than the page. Reload the page and try again.')
  const stories: Story[] = []
  for (const one of raw.stories as ({ id?: unknown } | null)[]) {
    const story = parseStory(one?.id, one)
    const name = `The story "${String(one?.id)}"`
    if (!story) return no(`${name} in this file is broken. Nothing changed.`)
    if (!story.card && !isOpen(story.id)) return no(`${name} in this file has no card. Nothing changed.`)
    if (stories.some((s) => s.id === story.id)) return no(`${name} is in this file twice. Nothing changed.`)
    if (JSON.stringify(toStore(story)).length > MAX_STORY)
      return no(`${name} is too long for my account. Nothing changed.`)
    stories.push(story)
  }
  const pictures = new Map<string, Picture>()
  for (const [id, one] of Object.entries((raw.pictures as object | undefined) ?? {})) {
    const picture = readPicture(id, one)
    if (!picture) return no('A picture in this file is broken. Nothing changed.')
    pictures.set(id, picture)
  }
  return { ok: true, file: { stories, pictures } }
}
