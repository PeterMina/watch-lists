// The Arabic words that change with the book and the number.

import { ar } from '../../shared/arabic'
import type { Book, Episode } from './model'

/** Psalms is the one book whose chapters have a name of their own. */
const PSALMS = 21

/** One, two, three to ten, and more */
type Forms = readonly [one: string, two: string, few: string, many: string]
export const CHAPTERS: Forms = ['أصحاح واحد', 'أصحاحين', 'أصحاحات', 'أصحاح']
const PSALMS_FORMS: Forms = ['مزمور واحد', 'مزمورين', 'مزامير', 'مزمور']
const EPISODES: Forms = ['حلقة واحدة', 'حلقتين', 'حلقات', 'حلقة']
const BOOKS_FORMS: Forms = ['سفر واحد', 'سفرين', 'أسفار', 'سفر']

export function countText(n: number, [one, two, few, many]: Forms) {
  if (n === 1) return one
  if (n === 2) return two
  return `${ar(n)} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`
}

/** "الأصحاح ٤", or "الأصحاحات ٢٥–٢٨" when they share a video */
export function episodeName({ n }: Book, { chapters }: Episode) {
  const [first, last] = [chapters[0], chapters[chapters.length - 1]]
  if (last === 0) return 'المقدمة'
  const [one, two, few] = n === PSALMS ? ['المزمور', 'المزمورين', 'المزامير'] : ['الأصحاح', 'الأصحاحين', 'الأصحاحات']
  if (first === last) return `${one} ${ar(first)}`
  return last === first + 1 ? `${two} ${ar(first)} و${ar(last)}` : `${few} ${ar(first)}–${ar(last)}`
}

/** In its place among the numbers of a book */
export const numberText = ({ chapters }: Episode) =>
  chapters[0] === 0 ? 'مقدمة' : [...new Set([chapters[0], chapters[chapters.length - 1]])].map(ar).join('–')

/** What to call the videos of a chapter that has more than one */
export const PARTS = ['الأول', 'التاني', 'التالت', 'الرابع']

/** "إنجيل يوحنا، الأصحاح ٤" */
export const placeText = (book: Book, episode: Episode) => `${book.title}، ${episodeName(book, episode)}`

/** What there is to watch in a book */
export function bookText({ n, chapters, episodes }: Book) {
  const forms = n === PSALMS ? PSALMS_FORMS : CHAPTERS
  const all = countText(chapters, forms)
  if (chapters === 1) return all
  const each = episodes.filter((e) => e.chapters[0] > 0).length
  return each < chapters ? `${all} في ${countText(each, EPISODES)}` : `${all}، فيديو لكل ${forms[3]}`
}

export const seenText = (seen: number, total: number, finished: number) =>
  `شفت ${ar(seen)} من ${ar(total)} حلقة` + (finished ? `، وخلّصت ${countText(finished, BOOKS_FORMS)}` : '')
