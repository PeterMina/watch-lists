// Draws the whole Brilliant Log page in a test browser, with the real courses, and clicks through it.

import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BrilliantLog from '../BrilliantLog'
import { brilliantList, STORAGE_KEY } from '../state'

const slugs = (id: string) => brilliantList.paths.find((p) => p.id === id)!.courses.map((c) => c.slug)

function draw(watched?: string[], last = '') {
  if (watched) localStorage.setItem(STORAGE_KEY, JSON.stringify({ watched, last }))
  return render(
    <MemoryRouter>
      <BrilliantLog />
    </MemoryRouter>,
  )
}
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
const part = (name: string) => screen.getByRole('region', { name })
const pathsIn = (name: string) =>
  within(part(name))
    .getAllByRole('heading', { level: 3 })
    .map((h) => within(h).getByRole('button').textContent)
const path = (name: string) => screen.getByRole('button', { name })
const tab = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => vi.stubGlobal('scrollBy', vi.fn()))
afterEach(() => vi.unstubAllGlobals())

describe('before you start', () => {
  it('shows every math path closed, and where to start', () => {
    draw()
    expect(screen.getByText('0 of 68 courses done')).toBeInTheDocument()
    expect(screen.getByText('Start here, or anywhere')).toBeInTheDocument()
    expect(pathsIn('All learning paths')).toHaveLength(8)
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Learning now' })).toBeNull()
  })

  it('shows the paths of another subject', () => {
    draw()
    tab('CS')
    expect(pathsIn('All learning paths')).toEqual(['Programming & CS', 'Python', 'Technology'])
    tab('Science')
    expect(pathsIn('All learning paths')).toEqual(['Science'])
  })
})

describe('ticking', () => {
  it('a path you start moves up, stays open, and is what comes next', () => {
    draw()
    tab('CS')
    fireEvent.click(path('Python'))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Thinking in Python' }))
    expect(pathsIn('Learning now')[0]).toBe('Python')
    expect(path('Python')).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('checkbox', { name: 'Thinking in Python' })).toHaveFocus()
    expect(within(part('Functions in Python')).getByText('Python, course 2 of 6')).toBeInTheDocument()
    expect(stored()).toEqual({ watched: ['thinking-in-python'], last: 'python' })
  })

  it('"I finished it" ticks the course and goes on', () => {
    draw(slugs('python').slice(0, 2), 'python')
    fireEvent.click(screen.getByRole('button', { name: 'I finished it' }))
    expect(stored().watched).toEqual(slugs('python').slice(0, 3))
    expect(screen.getByText('3 of 68 courses done')).toBeInTheDocument()
  })

  it('a finished path goes to Finished', () => {
    draw(slugs('science').slice(1), 'science')
    fireEvent.click(screen.getByRole('button', { name: 'I finished it' }))
    expect(pathsIn('Finished')).toContain('Science')
    expect(within(part('Finished')).getAllByText('Done').length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: 'Open on Brilliant' }).getAttribute('href')).toMatch(
      /^https:\/\/brilliant\.org\/courses\//,
    )
  })

  it('an untick is kept too', () => {
    draw(slugs('python').slice(0, 1), 'python')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Thinking in Python' }))
    expect(stored().watched).toEqual([])
  })

  it('says so when you did all of them', () => {
    draw([...brilliantList.courses], 'python')
    expect(screen.getByRole('heading', { name: 'All 68 courses are done' })).toBeInTheDocument()
    expect(screen.getByText('You already started every path here.')).toBeInTheDocument()
    expect(pathsIn('Finished')).toHaveLength(13)
  })
})

it('a path opens and closes', () => {
  draw()
  fireEvent.click(path('Calculus'))
  expect(path('Calculus')).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getAllByRole('checkbox')).toHaveLength(5)
  fireEvent.click(path('Calculus'))
  expect(screen.queryByRole('checkbox')).toBeNull()
})
