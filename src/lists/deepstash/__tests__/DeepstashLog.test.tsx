// Draws the whole Deepstash Log page in a test browser, with the real books, and moves them around.

import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import DeepstashLog from '../DeepstashLog'
import { deepstashList, STORAGE_KEY } from '../state'

const id = (name: string) => deepstashList.books.find((b) => b.name === name)!.id

function draw(stored?: object) {
  if (stored) localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
  return render(
    <MemoryRouter>
      <DeepstashLog />
    </MemoryRouter>,
  )
}
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
const shelf = (name: 'To read' | 'Finished') => within(screen.getByRole('region', { name }))
const take = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const card = (name: string) => within(screen.getByRole('group', { name }))
const press = (where: { getByRole: typeof screen.getByRole }, name: string) =>
  fireEvent.click(where.getByRole('button', { name }))
const now = () => screen.queryByRole('region', { name: 'Reading now' })
function add(name: string) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Name of the book' }), { target: { value: name } })
  fireEvent.click(screen.getByRole('button', { name: 'Add it' }))
}

it('starts with 31 books to read', () => {
  draw()
  expect(shelf('To read').getAllByRole('button')).toHaveLength(31)
  expect(screen.getByText('31 books are on the shelf. Take one down to start.')).toBeInTheDocument()
  expect(screen.getByText('Nothing here yet. Books you finish stand on this shelf.')).toBeInTheDocument()
  expect(now()).toBeNull()
})

describe('a book', () => {
  it('opens a card with its own link, and Escape puts it back', () => {
    draw()
    take('Atomic Habits')
    const c = card('Atomic Habits')
    expect(c.getByText('James Clear')).toBeInTheDocument()
    expect(c.getByRole('link', { name: 'Open in Deepstash' })).toHaveAttribute(
      'href',
      deepstashList.byId[id('Atomic Habits')].url,
    )
    fireEvent.keyDown(c.getByRole('link'), { key: 'Escape' })
    expect(screen.queryByRole('group', { name: 'Atomic Habits' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Atomic Habits' })).toHaveFocus()
  })

  it('that you start reading goes to the top, and the last one started is in front', () => {
    draw()
    take('Deep Work')
    press(card('Deep Work'), 'Start reading')
    expect(within(now()!).getByRole('heading', { name: 'Deep Work' })).toBeInTheDocument()
    expect(now()).toHaveFocus()
    take('Atomic Habits')
    press(card('Atomic Habits'), 'Start reading')
    expect(within(now()!).getByRole('heading', { name: 'Atomic Habits' })).toBeInTheDocument()
    expect(shelf('To read').getAllByRole('button')).toHaveLength(29)
    take('Deep Work') // under "Also reading"
    expect(within(now()!).getByRole('heading', { name: 'Deep Work' })).toBeInTheDocument()
    expect(stored()).toMatchObject({ last: id('Deep Work'), finished: [] })
  })

  it('under "Also reading" comes before the open book, on the page and for the Tab key', () => {
    draw({ reading: [id('Range'), id('Deep Work')], last: id('Range') })
    const also = screen.getByRole('button', { name: 'Deep Work' })
    expect(also.compareDocumentPosition(now()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('that you finish stands on the other shelf, and can come back', () => {
    draw({ reading: [id('Range')], last: id('Range') })
    press(within(now()!), 'Finished it')
    expect(now()).toBeNull()
    expect(shelf('Finished').getByText('1 book')).toBeInTheDocument()
    expect(screen.getByText('You finished 1 book. 30 more are waiting on the shelf.')).toBeInTheDocument()
    take('Range')
    press(card('Range'), 'Not finished')
    expect(shelf('To read').getAllByRole('button')).toHaveLength(31)
    expect(stored()).toEqual({ finished: [], reading: [], last: '', added: [] })
  })

  it('leaves the keyboard on the book beside it', () => {
    draw()
    const [first, second] = deepstashList.books
    take(first.name)
    press(card(first.name), 'Finished it')
    expect(screen.getByRole('button', { name: second.name })).toHaveFocus()
  })
})

describe('your own books', () => {
  it('go on the shelf, are kept, and can be removed', () => {
    draw()
    add('  The Hobbit ')
    expect(screen.getByText('“The Hobbit” is on your shelf.')).toBeInTheDocument()
    expect(shelf('To read').getAllByRole('button')[0]).toHaveTextContent('The Hobbit')
    expect(stored().added).toEqual(['The Hobbit'])
    take('The Hobbit')
    expect(card('The Hobbit').queryByRole('link')).toBeNull()
    press(card('The Hobbit'), 'Remove from my shelf')
    expect(screen.queryByRole('button', { name: 'The Hobbit' })).toBeNull()
    expect(stored().added).toEqual([])
  })

  it('that are here already are shown to you instead', () => {
    draw({ reading: [id('Range')], last: id('Range') })
    add('atomic habits')
    expect(screen.getByText('“atomic habits” is already here.')).toBeInTheDocument()
    expect(card('Atomic Habits').getByRole('button', { name: 'Start reading' })).toBeInTheDocument()
    add('range')
    expect(now()).toHaveFocus()
    expect(stored().added ?? []).toEqual([])
  })

  it('need a name', () => {
    draw()
    add('   ')
    expect(screen.getByText('Type a name first.')).toBeInTheDocument()
  })
})

it('clearing the shelf asks first', () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  draw({ finished: [id('Range')], added: ['The Hobbit'] })
  take('Clear my shelf')
  expect(confirm).toHaveBeenCalledWith(
    'Clear your shelf? Every book goes back to To read, and the books you added are removed.',
  )
  expect(stored().finished).toHaveLength(1)
  confirm.mockReturnValue(true)
  take('Clear my shelf')
  expect(stored()).toEqual({ finished: [], reading: [], last: '', added: [] })
  confirm.mockRestore()
})

it('a finished book lies on the pile under the cat, and the pile never gets higher than seven', () => {
  const pile = () => [...document.querySelectorAll('.pile span')].map((b) => b.textContent)
  const names = deepstashList.books.map((b) => b.name)
  const { unmount } = draw({ finished: [id('Range')], reading: [id('Deep Work')], last: id('Deep Work') })
  expect(pile()).toEqual(['Range'])
  press(within(now()!), 'Finished it')
  expect(pile().sort()).toEqual(['Deep Work', 'Range'])
  unmount()
  draw({ finished: names.slice(0, 10).map(id) })
  expect(pile()).toHaveLength(7)
  expect(shelf('Finished').getAllByRole('button')).toHaveLength(10)
})
