// English Log: RealLife English's lessons, grouped by the movie or series they use.
// Works out what to watch next and what a search finds. No React here, so it can be tested on its own.

export type Kind = 'movie' | 'series'
export type Tag = 'Marvel' | 'Disney' | 'Star Wars'

export interface Lesson {
  /** The video's id on YouTube. It's also the id of the tick. */
  id: string
  minutes: number
  /** What the lesson is about: "Po Meets Shifu". Missing when the video only names the movie. */
  scene?: string
  /** When the video came out: "2025-08". Missing when it couldn't be read. */
  month?: string
  level?: 'advanced' | 'intermediate'
  /** Set when the lesson isn't a normal scene: "interview, not a scene". */
  note?: string
  /** RealLife's own link to practice this lesson in their app. */
  app?: string
  /** Other words from the video's title, only for searching. */
  also?: string
}

export interface RawGroup {
  id: string
  name: string
  kind: Kind
  tag?: Tag
  /** Newest first. */
  lessons: Lesson[]
}

export interface RawList {
  /** The day the channel was read. */
  checked: string
  groups: RawGroup[]
}

export interface Group extends RawGroup {
  minutes: number
  nameWords: string[]
  /** The name in one piece, for people who type "ironman". */
  joined: string
  /** Every word a search can hit: the name, the scenes and the video titles. */
  words: string[]
}

export interface EnglishList {
  checked: string
  groups: Group[]
  total: number
  byId: Record<string, { group: Group; lesson: Lesson }>
}

export interface EnglishState {
  watched: ReadonlySet<string>
  /** The lesson ticked last, so Next up stays with its movie. Empty if none. */
  last: string
}

/** RealLife English's own video. */
export const videoLink = (l: Lesson) => `https://www.youtube.com/watch?v=${l.id}`

/* ---------- words, for searching ---------- */

/** "Pokémon & the Café" -> ["pokemon", "and", "the", "cafe"] */
function wordsOf(text: string): string[] {
  const plain = text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’‘`´.]/g, '')
  return plain.match(/[\p{L}\p{N}]+/gu) ?? []
}

/** The same, plus "spiderman" for "Spider-Man". */
const hitWords = (text: string) => [...new Set([...wordsOf(text), ...wordsOf(text.replace(/-/g, ''))])]

export function buildList(raw: RawList): EnglishList {
  const groups = raw.groups.map((g): Group => {
    const nameWords = hitWords(g.name)
    const inside = g.lessons.flatMap((l) => hitWords(`${l.scene ?? ''} ${l.also ?? ''}`))
    return {
      ...g,
      minutes: g.lessons.reduce((n, l) => n + l.minutes, 0),
      nameWords,
      joined: wordsOf(g.name).join(''),
      words: [...new Set([...nameWords, ...inside])],
    }
  })
  return {
    checked: raw.checked,
    groups,
    total: groups.reduce((n, g) => n + g.lessons.length, 0),
    byId: Object.fromEntries(groups.flatMap((group) => group.lessons.map((lesson) => [lesson.id, { group, lesson }]))),
  }
}

/* ---------- search ---------- */

export const FILTERS = [
  { id: 'all', name: 'All' },
  { id: 'movies', name: 'Movies' },
  { id: 'series', name: 'Series' },
  { id: 'marvel', name: 'Marvel' },
  { id: 'disney', name: 'Disney' },
] as const
export type FilterId = (typeof FILTERS)[number]['id']

const inFilter: Record<FilterId, (g: Group) => boolean> = {
  all: () => true,
  movies: (g) => g.kind === 'movie',
  series: (g) => g.kind === 'series',
  marvel: (g) => g.tag === 'Marvel',
  disney: (g) => g.tag === 'Disney',
}

export interface SearchResult {
  groups: Group[]
  /**
   * all: nothing typed. match: these have what was typed. elsewhere: they do too, but not in the chosen
   * filter. close: nothing has it, these share a word. none: nothing at all.
   */
  found: 'all' | 'match' | 'elsewhere' | 'close' | 'none'
}

/** Words too common to call two names close. */
const SMALL = new Set(['the', 'and', 'with', 'for', 'from', 'you', 'your', 'his', 'her', 'this', 'that', 'part'])

/** Words people add around a name: "marvel movies", "friends lessons". */
const EXTRA = new Set(['movie', 'movies', 'series', 'show', 'shows', 'lesson', 'lessons'])

const starts = (words: string[], typed: string) => words.some((w) => w.startsWith(typed))

/**
 * Every typed word must start a word of the group, or the whole text must be its family ("marvel")
 * or start its name with the spaces left out ("ironman").
 */
export function search(list: EnglishList, filter: FilterId, query: string): SearchResult {
  const all = wordsOf(query)
  const named = all.filter((w) => !EXTRA.has(w))
  const typed = named.length ? named : all
  const chosen = list.groups.filter(inFilter[filter])
  if (!typed.length) return { groups: chosen, found: 'all' }

  const family = (g: Group) => !!g.tag && wordsOf(g.tag).join(' ').startsWith(typed.join(' '))
  const joined = typed.join('')
  const byName = (g: Group) =>
    typed.every((w) => starts(g.nameWords, w)) || (joined.length > 3 && g.joined.startsWith(joined))
  const hits = list.groups.filter((g) => family(g) || byName(g) || typed.every((w) => starts(g.words, w)))
  const sorted = [...hits.filter(byName), ...hits.filter((g) => !byName(g))]
  const here = sorted.filter(inFilter[filter])
  if (here.length) return { groups: here, found: 'match' }
  if (sorted.length) return { groups: sorted, found: 'elsewhere' }

  const big = typed.filter((w) => w.length > 2 && !SMALL.has(w))
  const close = list.groups.filter((g) => {
    const tag = wordsOf(g.tag ?? '')
    return big.some((w) => tag.includes(w) || starts(g.nameWords, w))
  })
  return { groups: close, found: close.length ? 'close' : 'none' }
}

/* ---------- progress ---------- */

export interface NextLesson {
  group: Group
  lesson: Lesson
  /** Its place in the group, counted from 1. */
  number: number
}

export interface EnglishProgress {
  done: number
  total: number
  /** Movies and series with every lesson ticked. */
  finishedCount: number
  /** Null when nothing is started, or everything started is finished. */
  next: NextLesson | null
  /** The movie or series you just finished, when there's nothing next. */
  finished: Group | null
}

export const doneIn = (g: Group, watched: ReadonlySet<string>) => g.lessons.filter((l) => watched.has(l.id)).length

/** The first lesson you haven't watched. */
export const nextIn = (g: Group, watched: ReadonlySet<string>) => g.lessons.find((l) => !watched.has(l.id))

/** now: Watching now. list: the ones to pick from, or what a search found. done: the Watched tab. */
export type ShelfId = 'now' | 'list' | 'done'

/** The one movie or series that is open, and the shelf you opened it on. */
export interface Open {
  id: string
  shelf: ShelfId
}

export interface Shelves {
  now: Group[]
  fresh: Group[]
  finished: Group[]
}

/**
 * Sorts the movies and series on their shelves. Watching now and the finished ones: the one ticked last
 * comes first (`watched` keeps the order). The new ones keep the list's order.
 * The open one stays on the shelf you opened it on, so it never vanishes while you're ticking.
 */
export function shelves(list: EnglishList, { watched, last }: EnglishState, open: Open | null = null): Shelves {
  const ticked = new Map<Group, number>()
  let n = 0
  for (const id of [...watched, last]) {
    const g = list.byId[id]?.group
    if (g && (watched.has(id) || ticked.has(g))) ticked.set(g, ++n)
  }
  const shelfOf = (g: Group): ShelfId => {
    if (g.id === open?.id) return open.shelf
    if (!ticked.has(g)) return 'list'
    return nextIn(g, watched) ? 'now' : 'done'
  }
  const on = (shelf: ShelfId) => list.groups.filter((g) => shelfOf(g) === shelf)
  /** An open one with no ticks left goes first. */
  const rank = (g: Group) => ticked.get(g) ?? Infinity
  const latest = (shelf: ShelfId) => on(shelf).sort((a, b) => rank(b) - rank(a))
  return { now: latest('now'), fresh: on('list'), finished: latest('done') }
}

export function getProgress(list: EnglishList, state: EnglishState): EnglishProgress {
  const { watched } = state
  const { now, finished } = shelves(list, state)
  const group = now[0]
  const lesson = group && nextIn(group, watched)
  return {
    done: list.groups.reduce((n, g) => n + doneIn(g, watched), 0),
    total: list.total,
    finishedCount: finished.length,
    next: lesson ? { group, lesson, number: group.lessons.indexOf(lesson) + 1 } : null,
    finished: group ? null : (finished[0] ?? null),
  }
}

/**
 * Ticks or unticks a lesson. Ticking makes its movie the one Next up follows. Undoing that tick goes
 * back to the one ticked before it (`watched` keeps the order), so a wrong tick doesn't lose your place.
 */
export function setTick(state: EnglishState, id: string, on: boolean): EnglishState {
  const watched = new Set(state.watched)
  if (!on) {
    watched.delete(id)
    return { watched, last: id === state.last ? ([...watched].pop() ?? '') : state.last }
  }
  watched.add(id)
  return { watched, last: id }
}
