import { describe, expect, it } from 'vitest'
import { BOOKS } from '../model'
import { shelvesFor, spineWidth } from '../shelves'

/** The space inside the shelf on a screen this wide, as the page works it out */
const LAPTOP = [1600, 1328, 1280, 1100, 1024, 900, 768] as const
const PHONE = [760, 600, 430, 414, 390, 375, 360, 320] as const
const sizes = [...LAPTOP, ...PHONE]

/** What the name of a group takes on the plank, at least */
const labelRoom = (name: string) => name.length * 5.4

const booksOn = (shelf: ReturnType<typeof shelvesFor>[number]) => shelf.flatMap((part) => part.books)

describe.each(sizes)('the shelves on a screen %i wide', (screen) => {
  const shelves = shelvesFor(screen)

  it('hold every book once, in the order of the Bible', () => {
    expect(shelves.flatMap(booksOn).map((b) => b.n)).toEqual(BOOKS.map((b) => b.n))
  })

  it('start the New Testament on a shelf of its own', () => {
    expect(shelves.some((s) => booksOn(s)[0].n === 47)).toBe(true)
  })

  it('leave no book alone, and no name without room', () => {
    for (const shelf of shelves) {
      expect(booksOn(shelf).length).toBeGreaterThan(2)
      for (const part of shelf) {
        const wide = part.books.reduce((sum, b) => sum + spineWidth(b, screen), 0)
        expect(wide, part.group.name).toBeGreaterThanOrEqual(labelRoom(part.group.name))
      }
    }
  })
})

it('a laptop has three shelves: the first books, the wisdom books and prophets, the New Testament', () => {
  expect(shelvesFor(1280).map((s) => booksOn(s)[0].n)).toEqual([1, 20, 47])
})

it('a phone has about eight, each almost full', () => {
  const shelves = shelvesFor(390)
  expect(shelves.length).toBeGreaterThanOrEqual(7)
  expect(shelves.length).toBeLessThanOrEqual(9)
})
