// How the books stand on the shelves of a screen: as few shelves as fit, each about full, and the books of a
// group together.

import { BOOKS, type Book, type Group } from './model'

/** The books of one group that stand together on a shelf */
export interface Part {
  group: Group
  books: Book[]
}
export type Shelf = Part[]

/** The page changes to its phone look here, like bible.css */
export const PHONE = 760
const isPhone = (screen: number) => screen <= PHONE

/** A thicker book has more chapters. The books grow a little from this, to fill their shelf. */
export const spineWidth = ({ chapters }: Book, screen: number) =>
  isPhone(screen) ? 29 + Math.min(chapters, 70) * 0.17 : 33 + Math.min(chapters, 80) * 0.42

/** Books are never all as tall, but a book always has the same height. */
export const spineHeight = ({ chapters, name }: Book, screen: number) =>
  isPhone(screen) ? 138 + ((chapters * 7 + name.length * 3) % 16) : 196 + ((chapters * 11 + name.length * 5) % 30)

/** Between two books, and between two groups */
const spaces = (screen: number) => (isPhone(screen) ? { book: 2, group: 7 } : { book: 3, group: 12 })

/** The width inside a shelf: the page without its margins, and without the ends of the plank */
const shelfWidth = (screen: number) => (isPhone(screen) ? screen - 40 : Math.min(screen, 1328) - 68)

/** The price of a shelf is how empty it is, squared. Added to it when it cuts a group in two: */
const CUT = 0.05
/** and when only one or two books of the group stay together, or the group is a small one */
const UGLY_CUT = 0.5

function fill(books: Book[], screen: number): Book[][] {
  const room = shelfWidth(screen)
  const space = spaces(screen)
  const ofGroup = (book: Book, list: Book[]) => list.filter((b) => b.group === book.group).length

  /** For the first `end` books: the best cost, and where their last shelf starts */
  const best = [{ cost: 0, start: 0 }]
  for (let end = 1; end <= books.length; end++) {
    best[end] = { cost: Infinity, start: end - 1 }
    let used = -space.book
    for (let start = end - 1; start >= 0; start--) {
      const newGroup = start < end - 1 && books[start].group !== books[start + 1].group
      used += spineWidth(books[start], screen) + (newGroup ? space.group : space.book)
      if (used > room && start < end - 1) break
      let cost = ((room - used) / room) ** 2
      if (end < books.length && books[end].group === books[end - 1].group) {
        const cut = books[end]
        const few = Math.min(ofGroup(cut, books.slice(end)), ofGroup(cut, books.slice(start, end))) < 3
        cost += few || ofGroup(cut, books) <= 5 ? UGLY_CUT : CUT
      }
      if (best[start].cost + cost < best[end].cost) best[end] = { cost: best[start].cost + cost, start }
    }
  }
  const shelves: Book[][] = []
  for (let end = books.length; end > 0; end = best[end].start) shelves.unshift(books.slice(best[end].start, end))
  return shelves
}

const parts = (books: Book[]): Shelf =>
  books.reduce<Shelf>((shelf, book) => {
    const part = shelf[shelf.length - 1]
    if (part?.group === book.group) part.books.push(book)
    else shelf.push({ group: book.group, books: [book] })
    return shelf
  }, [])

/** Every shelf of a screen this wide. The New Testament starts on one of its own. */
export function shelvesFor(screen: number): Shelf[] {
  const old = BOOKS.filter((b) => !b.group.newTestament)
  return [...fill(old, screen), ...fill(BOOKS.slice(old.length), screen)].map(parts)
}
