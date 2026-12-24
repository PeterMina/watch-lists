// Draws the whole Brilliant Log page in a test browser, with the real courses, and clicks through it.

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BrilliantLog from '../BrilliantLog'
import { brilliantList, STORAGE_KEY, ticksFileOf } from '../state'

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
const inList = () => within(part('All learning paths'))
const path = (name: string) =>
  inList()
    .getAllByRole('button', { name })
    .find((b) => b.hasAttribute('aria-expanded'))!
const hero = () => screen.getByRole('heading', { level: 1 }).parentElement!
const pads = (name = 'Learning now') => within(part(name))
const pad = (name: string, where?: string) => pads(where).getByRole('checkbox', { name })
const pills = (where?: string) =>
  pads(where)
    .queryAllByRole('button')
    .map((b) => `${b.textContent}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}`)
const bigCards = () =>
  [...hero().querySelectorAll<HTMLElement>('.tilted li')].map((li) => within(li).getByRole('button'))

const scrolled = vi.fn()
beforeEach(() => {
  vi.stubGlobal('scrollBy', vi.fn())
  Element.prototype.scrollIntoView = function () {
    scrolled(this.id)
  }
})
afterEach(() => {
  vi.unstubAllGlobals()
  scrolled.mockReset()
  delete (Element.prototype as Partial<Element>).scrollIntoView
})

describe('before you start', () => {
  it('shows all 13 paths closed, and where to start', () => {
    draw()
    expect(hero()).toHaveTextContent('13 learning paths and 68 courses')
    expect(hero()).toHaveTextContent('None done yet.')
    expect(part('Next up: Fractions')).toHaveTextContent('Math Foundations is a good place to start.')
    expect(inList().getAllByRole('heading', { level: 3 })).toHaveLength(13)
    expect(inList().queryByRole('checkbox')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Learning now' })).toBeNull()
    expect(pads('Start here').getAllByRole('checkbox')).toHaveLength(6)
  })

  it('a card at the top shows its path as pads', () => {
    draw()
    const card = bigCards().find((b) => b.textContent!.startsWith('Calculus'))!
    fireEvent.click(card)
    expect(pads('Start here').getByRole('heading', { level: 3 })).toHaveTextContent('Calculus')
    expect(scrolled).toHaveBeenLastCalledWith('learning')
    expect(part('Start here')).toHaveFocus()
    expect(stored()).toBeNull()
  })

  it('a subject button goes to that part of the list', () => {
    draw()
    fireEvent.click(inList().getByRole('button', { name: 'CS' }))
    expect(scrolled).toHaveBeenLastCalledWith('subject-Programming')
    expect(inList().getByRole('group', { name: 'CS' })).toHaveFocus()
  })
})

describe('ticking', () => {
  it('a pad starts its path, and the next course takes over', () => {
    draw()
    fireEvent.click(bigCards().find((b) => b.textContent!.startsWith('Calculus'))!)
    const [first, second] = brilliantList.paths.find((p) => p.id === 'advanced-math')!.courses
    pad(first.name, 'Start here').focus()
    fireEvent.click(pad(first.name, 'Start here'))
    expect(pad(first.name)).toBeChecked()
    expect(pad(first.name)).toHaveFocus()
    expect(part(`Next up: ${second.name}`)).toHaveTextContent('Course 2 of 5 in Calculus')
    expect(stored()).toEqual({ watched: [first.slug], last: 'advanced-math' })
    expect(bigCards()[0]).toHaveTextContent(/^Calculus.*1 of 5 courses done$/)
  })

  it('ticking in the list moves the pads there too, and its card stays open', () => {
    draw(slugs('science').slice(0, 1), 'science')
    fireEvent.click(path('Python'))
    const box = inList().getByRole('checkbox', { name: 'Thinking in Python' })
    box.focus()
    fireEvent.click(box)
    expect(path('Python')).toHaveAttribute('aria-expanded', 'true')
    expect(box).toHaveFocus()
    expect(box).toBeChecked()
    expect(pads().getByRole('heading', { level: 3 })).toHaveTextContent('Python')
    expect(pad('Thinking in Python')).toBeChecked()
    expect(stored()).toEqual({ watched: [slugs('science')[0], 'thinking-in-python'], last: 'python' })
  })

  it('"I finished it" ticks the course and goes on', () => {
    draw(slugs('python').slice(0, 2), 'python')
    expect(part('Next up: Recursion in Python')).toHaveTextContent('You did 2 of 6 courses in Python.')
    fireEvent.click(screen.getByRole('button', { name: 'I finished it' }))
    expect(stored().watched).toEqual(slugs('python').slice(0, 3))
    expect(part('Next up: Algorithms in Python')).toHaveTextContent('You did 3 of 6 courses in Python.')
    expect(screen.getByRole('heading', { name: '65 courses to go' })).toBeInTheDocument()
  })

  it('a path you finish says so on its pads and in the list, and stays until you go on', () => {
    draw(slugs('science').slice(0, -1), 'science')
    const last = brilliantList.paths.find((p) => p.id === 'science')!.courses.at(-1)!
    fireEvent.click(pad(last.name))
    expect(pads('Finished').getByText('You finished this path')).toBeInTheDocument()
    expect(within(path('Science').closest('article')!).getByText('Done')).toBeInTheDocument()
    expect(pills('Finished')).toContain('Science*')
  })

  it('finishing the only path you started offers the next one', () => {
    const [math, algebra] = brilliantList.paths
    draw(slugs(math.id).slice(0, -1), math.id)
    fireEvent.click(pad(math.courses.at(-1)!.name))
    expect(pills('Finished')).toEqual([algebra.name, `${math.name}*`])
    fireEvent.click(pads('Finished').getByRole('button', { name: algebra.name }))
    expect(pads('Start here').getByRole('heading', { level: 3 })).toHaveTextContent(algebra.name)
  })

  it('counts one in the singular', () => {
    draw(slugs('python').slice(0, 1), 'python')
    expect(hero()).toHaveTextContent('1 is done.')
  })

  it('counts the last one in the singular too', () => {
    draw([...brilliantList.courses].slice(1), 'python')
    expect(screen.getByRole('heading', { name: '1 course to go' })).toBeInTheDocument()
  })

  it('an untick is kept too', () => {
    draw(slugs('python').slice(0, 1), 'python')
    fireEvent.click(pad('Thinking in Python'))
    expect(stored().watched).toEqual([])
    expect(hero()).toHaveTextContent('None done yet.')
  })

  it('says so when you did all of them', () => {
    draw([...brilliantList.courses], 'python')
    expect(screen.getByRole('heading', { name: 'All 68 courses are done' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Nothing left to learn here' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Learning now' })).toBeNull()
    expect(inList().getAllByText('Done')).toHaveLength(13)
    expect(screen.queryByRole('button', { name: 'I finished it' })).toBeNull()
  })
})

describe('the paths you are on', () => {
  it('have a button each: it shows that path, and changes no ticks', () => {
    const watched = [slugs('python')[0], slugs('science')[0]]
    draw(watched, 'python')
    expect(pills()[0]).toBe('Python*')
    fireEvent.click(pads().getByRole('button', { name: 'Science' }))
    expect(pills()).toContain('Science*')
    expect(pads().getByRole('heading', { level: 3 })).toHaveTextContent('Science')
    expect(stored()).toEqual({ watched, last: 'python' })
    expect(part('Next up: Functions in Python')).toBeInTheDocument()
  })

  it('"I finished it" brings back the pads of the path you finished it in', () => {
    draw([slugs('python')[0], slugs('science')[0]], 'python')
    fireEvent.click(pads().getByRole('button', { name: 'Science' }))
    fireEvent.click(screen.getByRole('button', { name: 'I finished it' }))
    expect(pads().getByRole('heading', { level: 3 })).toHaveTextContent('Python')
    expect(pad('Functions in Python')).toBeChecked()
  })

  it('"See the whole path" goes back to the one that is next', () => {
    draw([slugs('python')[0], slugs('science')[0]], 'python')
    fireEvent.click(pads().getByRole('button', { name: 'Science' }))
    fireEvent.click(screen.getByRole('button', { name: 'See the whole path' }))
    expect(pads().getByRole('heading', { level: 3 })).toHaveTextContent('Python')
    expect(scrolled).toHaveBeenLastCalledWith('learning')
  })
})

it('a path in the list opens and closes', () => {
  draw()
  fireEvent.click(path('Calculus'))
  expect(path('Calculus')).toHaveAttribute('aria-expanded', 'true')
  expect(inList().getAllByRole('checkbox')).toHaveLength(5)
  fireEvent.click(path('Calculus'))
  expect(inList().queryByRole('checkbox')).toBeNull()
})

describe('what must never go wrong with ticks', () => {
  it('Clear, after a Yes, empties the page and what is stored', () => {
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
    draw(slugs('python').slice(0, 2), 'python')
    fireEvent.click(screen.getByRole('button', { name: 'Clear my ticks' }))
    expect(stored()).toEqual({ watched: [], last: '' })
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0)
    expect(hero()).toHaveTextContent('None done yet.')
  })

  it('a loaded file shows its own path, not the one you looked at before', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { container } = draw([slugs('python')[0], slugs('science')[0]], 'python')
    fireEvent.click(pads().getByRole('button', { name: 'Science' }))
    const { name, text } = ticksFileOf({ watched: new Set(slugs('algebra').slice(0, 1)), last: 'algebra' })
    fireEvent.change(container.querySelector('input[type=file]')!, { target: { files: [new File([text], name)] } })
    await waitFor(() => expect(stored().last).toBe('algebra'))
    expect(pads().getByRole('heading', { level: 3 })).toHaveTextContent('Algebra Fundamentals')
  })

  it('every checkbox has its own id, with all paths open', () => {
    const { container } = draw(slugs('python').slice(0, 2), 'python')
    for (const p of brilliantList.paths) fireEvent.click(path(p.name))
    const ids = [...container.querySelectorAll('input[type=checkbox]')].map((e) => e.id)
    expect(ids).toHaveLength(72 + 6)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('what you tick stays under your finger when the page above it grows', () => {
    draw(slugs('python').slice(0, 1), 'python')
    const box = pad('Functions in Python')
    const tops = [300, 380]
    box.getBoundingClientRect = () => ({ top: tops.shift() }) as DOMRect
    fireEvent.click(box)
    expect(window.scrollBy).toHaveBeenCalledWith({ top: 80, behavior: 'instant' })
  })
})

it('the pictures follow the ticks', () => {
  const { container } = draw(slugs('python').slice(0, 2), 'python')
  const ways = [...container.querySelectorAll('.way li')]
  const done = (li: Element) => li.querySelector('.pad')!.innerHTML.includes('var(--t2)')
  expect(ways.map(done)).toEqual([true, true, false, false, false, false, false])
  expect(ways.map((li) => !!li.querySelector('.guide'))).toEqual([false, false, true, false, false, false, false])
  const heights = [...container.querySelectorAll<HTMLElement>('.col i')].map((i) => parseFloat(i.style.height))
  expect(heights.map((h) => h > 0)).toEqual([false, true, false, false])
})

it('every course goes to its own page on Brilliant, in a new tab', () => {
  draw(slugs('python').slice(0, 2), 'python')
  const link = pads().getByRole('link', { name: 'Recursion in Python' })
  expect(link).toHaveAttribute('href', `https://brilliant.org/courses/${slugs('python')[2]}/`)
  for (const name of ['Keep learning', 'Open it on Brilliant'])
    expect(screen.getByRole('link', { name })).toHaveAttribute('href', link.getAttribute('href'))
  expect(link).toHaveAttribute('target', '_blank')
})

it('counts each subject, and draws a different picture for every path', () => {
  const { container } = draw(slugs('data-analysis'), 'data-analysis')
  expect(part('See how far you are in each subject')).toHaveTextContent('Data5 of 5')
  const drawings = [...container.querySelectorAll('.path .picture')].map((e) => e.innerHTML)
  expect(drawings).toHaveLength(13)
  expect(new Set(drawings).size).toBe(13)
})

describe('the city', () => {
  const towers = () => within(screen.getByRole('list', { name: 'Every path as a tower' })).getAllByRole('button')
  const tower = (name: string) => towers().find((b) => b.textContent === name)!

  it('has a block for every course: solid when it is done', () => {
    draw(slugs('python').slice(0, 2), 'python')
    expect(towers()).toHaveLength(13)
    expect(document.querySelectorAll('.city svg > :is(.solid, .glass)')).toHaveLength(72) // 68 courses, four of them in two paths
    expect(document.querySelectorAll('.city .solid')).toHaveLength(2)
    expect(tower('Python').querySelectorAll('.solid')).toHaveLength(2)
    expect(tower('Python')).toHaveAccessibleName('Python: 2 of 6 courses done')
  })

  it('the cube stands on the path you are on, and only there', () => {
    draw(slugs('python').slice(0, 2), 'python')
    expect(document.querySelectorAll('.city .cube')).toHaveLength(1)
    expect(tower('Python').querySelector('.cube')).not.toBeNull()
  })

  it('a tower opens its path, like the cards do', () => {
    draw()
    fireEvent.click(tower('Calculus'))
    expect(pads('Start here').getByRole('heading', { level: 3 })).toHaveTextContent('Calculus')
    expect(scrolled).toHaveBeenLastCalledWith('learning')
  })
})
