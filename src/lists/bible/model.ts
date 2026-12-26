// The Bible with Father Luka Maher: 73 books, and his videos on each one.

import raw from './data/bible-2026-12-26.json'

export interface Video {
  /** YouTube's id */
  video: string
  seconds: number
}

/** What one tick stands for: a chapter (its video may be in two parts), or a few chapters that share a video. */
export interface Episode {
  /** The tick's id, which never changes: "50-4" for John 4 */
  id: string
  /** In a row, like [25, 26]. 0 is the introduction. */
  chapters: number[]
  videos: Video[]
}

export interface Group {
  name: string
  /** The colour of its spines, in cloths.css */
  cloth: string
  newTestament?: boolean
}

export interface Book {
  /** 1 to 73, its place in the Bible */
  n: number
  /** On the spine */
  name: string
  /** In full: "كورنثوس الأولى" */
  title: string
  group: Group
  chapters: number
  episodes: Episode[]
}

export const GROUPS: Group[] = [
  { name: 'أسفار موسى', cloth: 'cloth-law' },
  { name: 'التاريخ', cloth: 'cloth-history' },
  { name: 'الحكمة والشعر', cloth: 'cloth-wisdom' },
  { name: 'الأنبياء', cloth: 'cloth-prophets' },
  { name: 'المكابيين', cloth: 'cloth-history' },
  { name: 'الأناجيل والأعمال', cloth: 'cloth-gospels', newTestament: true },
  { name: 'رسائل بولس', cloth: 'cloth-paul', newTestament: true },
  { name: 'الرسائل الجامعة', cloth: 'cloth-letters', newTestament: true },
  { name: 'الرؤيا', cloth: 'cloth-end', newTestament: true },
]

/** A video, its length, and its chapter, or the first and last of a few */
type RawVideo = [video: string, seconds: number, about: number | [first: number, last: number]]
interface RawBook {
  name: string
  title?: string
  group: number
  chapters: number
  videos: RawVideo[]
}

const range = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, i) => first + i)

/** The videos come in the order of the chapters. One that shares a chapter with the one before belongs to it. */
function episodesOf(n: number, videos: RawVideo[]): Episode[] {
  const episodes: Episode[] = []
  for (const [video, seconds, about] of videos) {
    const [first, last] = typeof about === 'number' ? [about, about] : about
    const before = episodes[episodes.length - 1]
    if (before?.chapters.includes(first)) {
      before.chapters = range(before.chapters[0], Math.max(last, before.chapters[before.chapters.length - 1]))
      before.videos.push({ video, seconds })
    } else episodes.push({ id: `${n}-${first}`, chapters: range(first, last), videos: [{ video, seconds }] })
  }
  return episodes
}

const { checked, books } = raw as unknown as { checked: string; books: RawBook[] }

/** The day the videos were read from YouTube */
export const CHECKED = checked
export const BOOKS: Book[] = books.map(({ name, title = name, group, chapters, videos }, i) => ({
  n: i + 1,
  name,
  title,
  group: GROUPS[group],
  chapters,
  episodes: episodesOf(i + 1, videos),
}))
export const bookOf = (n: number) => BOOKS[n - 1]

const ids: ReadonlySet<string> = new Set(BOOKS.flatMap((b) => b.episodes.map((e) => e.id)))
export const isKnown = (id: unknown): id is string => typeof id === 'string' && ids.has(id)
export const TOTAL = ids.size

export const videoLink = ({ video }: Pick<Video, 'video'>) => `https://www.youtube.com/watch?v=${video}`

export const seenIn = (book: Book, watched: ReadonlySet<string>) =>
  book.episodes.filter((e) => watched.has(e.id)).length

export interface Place {
  book: Book
  episode: Episode
}

/** What to watch now: the book I ticked last goes on, then the ones after it, round the whole shelf. */
export function nextUp({ watched, last }: { watched: ReadonlySet<string>; last: string }): Place | null {
  const from = Math.max(0, Number(last) - 1)
  for (const book of [...BOOKS.slice(from), ...BOOKS.slice(0, from)]) {
    const episode = book.episodes.find((e) => !watched.has(e.id))
    if (episode) return { book, episode }
  }
  return null
}
