// Draws the whole Boot.dev Log page in a test browser, with the real path, and clicks through it.

import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BootdevLog from '../BootdevLog'
import { bootdevPath, STORAGE_KEY } from '../state'

const { steps } = bootdevPath
const idsOf = (number: number) => steps[number - 1].items.map((i) => i.id)
const all = Object.keys(bootdevPath.byId)

function draw(watched?: string[]) {
  if (watched) localStorage.setItem(STORAGE_KEY, JSON.stringify({ watched }))
  return render(
    <MemoryRouter>
      <BootdevLog />
    </MemoryRouter>,
  )
}
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')?.watched
const card = (number: number) => document.getElementById(`step-${steps[number - 1].id}`)!
const box = (number: number, name: RegExp) => within(card(number)).getByRole('checkbox', { name })
const gem = (name: RegExp) => within(screen.getByRole('list', { name: 'The 24 stops' })).getByRole('button', { name })

/** jsdom has no screen sizes: this one says yes to the phone question. */
const phone = () =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('max-width'),
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
beforeEach(() => vi.stubGlobal('scrollBy', vi.fn()))
afterEach(() => vi.unstubAllGlobals())

describe('before you start', () => {
  it('points at the first chapter, and nothing is ticked', () => {
    draw()
    expect(screen.getByRole('heading', { name: 'Start here: Learn Python for Beginners' })).toBeInTheDocument()
    expect(screen.getByText('Chapter 1 of 15: Introduction')).toBeInTheDocument()
    expect(screen.getByText('0 of 195 chapters and projects done')).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox')).toHaveLength(195)
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0)
    expect(document.title).toMatch(/^Boot\.dev Log/)
  })

  it('links to the course itself, in a new tab', () => {
    draw()
    const [enter] = screen.getAllByRole('link', { name: 'Enter Course' })
    expect(enter).toHaveAttribute('href', 'https://www.boot.dev/courses/learn-python-beginners')
    expect(enter).toHaveAttribute('target', '_blank')
  })
})

describe('ticking', () => {
  it('"I finished this chapter" ticks it and goes on to the next one', () => {
    draw([...idsOf(1), ...idsOf(2), ...idsOf(3), ...idsOf(4).slice(0, 4)])
    expect(screen.getByRole('heading', { name: 'Next up: Learn Git' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'I finished this chapter' }))
    expect(screen.getByText('Chapter 6 of 11: Merge')).toBeInTheDocument()
    expect(box(4, /Branching/)).toBeChecked()
    expect(stored()).toContain('learn-git/branching')
  })

  it('a tick and an untick are both kept', () => {
    draw()
    fireEvent.click(box(4, /Setup/))
    expect(stored()).toEqual(['learn-git/setup'])
    expect(within(card(4)).getByText('1 of 11 chapters')).toBeInTheDocument()
    expect(gem(/^4\. Learn Git, 1 of 11 chapters$/)).toBeInTheDocument()
    fireEvent.click(box(4, /Setup/))
    expect(stored()).toEqual([])
  })

  it('says where you are, and what is done', () => {
    draw(idsOf(1))
    expect(within(card(1)).getByText('Done')).toBeInTheDocument()
    expect(within(card(2)).getByText('You are here')).toBeInTheDocument()
    expect(card(2)).toHaveClass('now')
  })

  it('a project of your own is one tick', () => {
    draw(steps.slice(0, 10).flatMap((s) => s.items.map((i) => i.id)))
    expect(screen.getByText('Make something of your own')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'I finished this project' }))
    expect(within(card(11)).getByText('Finished')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Next up: Learn Go' })).toBeInTheDocument()
  })

  it('says so when the whole path is done', () => {
    draw(all)
    expect(screen.getByRole('heading', { name: 'You finished the path' })).toBeInTheDocument()
    expect(screen.getByText('195 of 195 chapters and projects done')).toBeInTheDocument()
    expect(screen.queryByText('You are here')).toBeNull()
  })
})

describe('on a phone', () => {
  const head = (number: number) => within(card(number)).getByRole('button')
  beforeEach(phone)

  it('only the card you are at is open, and a card opens and closes', () => {
    draw(idsOf(1))
    expect(head(2)).toHaveAttribute('aria-expanded', 'true')
    expect(head(1)).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(head(5))
    expect(head(5)).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(head(2))
    expect(head(2)).toHaveAttribute('aria-expanded', 'false')
  })

  it('finishing a stop opens the next one, and the one under your finger stays open', () => {
    draw([...idsOf(1), ...idsOf(2).slice(1)])
    fireEvent.click(box(2, /Command Line/))
    expect(head(2)).toHaveAttribute('aria-expanded', 'true')
    expect(head(3)).toHaveAttribute('aria-expanded', 'true')
  })

  it('a gem opens its card and goes to it', () => {
    draw()
    fireEvent.click(gem(/^12\. Learn Go/))
    expect(head(12)).toHaveAttribute('aria-expanded', 'true')
    expect(card(12)).toHaveFocus()
  })
})
