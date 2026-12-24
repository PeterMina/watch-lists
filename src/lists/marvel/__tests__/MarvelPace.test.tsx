// Draws the whole Marvel page in a test browser and clicks through it.

import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MarvelPace from '../MarvelPace'
import { marvelList, STORAGE_KEY } from '../state'

// Marvel Pace hides titles that aren't out yet, so fix today's date before the list is built.
vi.hoisted(() => vi.setSystemTime(new Date('2026-12-23T12:00:00')))

function renderWith(saved?: { watched: string[]; order?: string; switches?: string[] }) {
  if (saved) localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  return render(
    <MemoryRouter>
      <MarvelPace />
    </MemoryRouter>,
  )
}

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
const text = (id: string) => document.getElementById(id)!.textContent
const shownStops = () =>
  [...document.querySelectorAll<HTMLElement>('#track li')].filter((li) => !li.hidden).map((li) => li.textContent)
const tick = (name: string) => screen.getByRole('button', { name: `${name}, watched` })

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('the Marvel Pace page', () => {
  it('starts with the Marvel Studios movies and shows, Iron Man first', () => {
    renderWith()
    expect(screen.getByRole('heading', { level: 1, name: 'Marvel Pace' })).toBeInTheDocument()
    expect(text('progress-text')).toBe('0 of 55 watched')
    expect(text('next-up')).toBe('Next up: Iron Man, 2008. Go to Phase One')
    expect(screen.getByRole('link', { name: 'Go to Phase One' })).toHaveAttribute('href', '#phase-1')
    expect(shownStops()).toEqual(['1', '2', '3', '4', '5', '6'])
    expect(text('where')).toBe('Start with Phase One.')
    expect(document.querySelector<HTMLElement>('[data-id="x-men"]')!.hidden).toBe(true)
    expect(document.querySelector<HTMLElement>('[data-id="iron-man"]')!.hidden).toBe(false)
  })

  it('ticks and unticks a movie, and moves Next up', () => {
    renderWith()
    const ironMan = tick('Iron Man (2008)')
    fireEvent.click(ironMan)
    expect(ironMan).toHaveAttribute('aria-pressed', 'true')
    expect(stored().watched).toEqual(['iron-man'])
    expect(text('progress-text')).toBe('1 of 55 watched')
    expect(text('next-up')).toContain('Next up: The Incredible Hulk, 2008.')
    expect(text('where')).toBe('You are in Phase One. 1 of 6 watched.')
    fireEvent.click(ironMan)
    expect(stored().watched).toEqual([])
  })

  it('a skipped movie never blocks Next up', () => {
    renderWith({ watched: ['thor'] })
    expect(text('next-up')).toContain('Next up: Captain America: The First Avenger, 2011.')
  })

  it("story order follows Marvel's timeline", () => {
    renderWith()
    fireEvent.click(screen.getByRole('button', { name: 'Story order' }))
    expect(stored().order).toBe('story')
    expect(text('next-up')).toBe('Next up: Captain America: The First Avenger, 2011. Go to Long before Iron Man')
    expect(shownStops()).toEqual(['1', '2', '3', '4', '5', '6', '7'])
    expect(screen.getByRole('heading', { level: 2, name: "Not in Marvel's timeline" })).toBeInTheDocument()
  })

  it('switches add and hide groups, and Turn all on shows everything out so far', () => {
    renderWith()
    fireEvent.click(screen.getByRole('button', { name: 'X-Men (Fox)' }))
    expect(stored().switches).toEqual(['movies', 'shows', 'xmen'])
    expect(text('progress-text')).toBe('0 of 68 watched')
    expect(text('next-up')).toContain('Next up: X-Men, 2000.')
    expect(shownStops()[0]).toBe('Before')

    fireEvent.click(screen.getByRole('button', { name: 'Turn all on' }))
    expect(text('progress-text')).toBe('0 of 131 watched')

    for (const name of [
      'Movies',
      'Shows',
      'Animated',
      'Short films and specials',
      'Marvel TV and Netflix',
      'X-Men (Fox)',
      'Spider-Man (Sony)',
    ])
      fireEvent.click(screen.getByRole('button', { name }))
    expect(stored().switches).toEqual([])
    expect(text('progress-text')).toBe('Nothing to show')
    expect(screen.getByText('Every switch is off, so nothing shows. Turn one on above.')).toBeVisible()
  })

  it("shows titles that aren't out yet, with no tick box", () => {
    renderWith()
    const row = document.querySelector<HTMLElement>('[data-id="avengers-secret-wars"]')!
    expect(row.hidden).toBe(false)
    expect(within(row).queryByRole('button')).toBeNull()
    expect(row.textContent).toContain('Movie, comes out 17 December 2027')
  })

  it('clears every tick after asking', () => {
    renderWith({ watched: ['iron-man', 'thor'] })
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(true)
    fireEvent.click(screen.getByRole('button', { name: 'Clear my ticks' }))
    expect(ask).toHaveBeenCalledWith('Clear all your ticks on this page?')
    expect(stored().watched).toEqual([])
  })

  it('saves a ticks file', () => {
    renderWith({ watched: ['iron-man', 'thor'] })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test')
    fireEvent.click(screen.getByRole('button', { name: 'Save my ticks to a file' }))
    expect(click).toHaveBeenCalledOnce()
    expect(screen.getByRole('status').textContent).toMatch(
      /^Saved 2 ticks to "marvel-pace-ticks-\d{4}-\d{2}-\d{2}\.json"\./,
    )
  })

  it('loads a ticks file after asking, with its order and switches', async () => {
    renderWith({ watched: ['iron-man'] })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const file = new File(
      [
        JSON.stringify({
          page: 'Marvel Pace',
          saved: '2026-12-23',
          watched: ['thor', 'nope', 'loki-s1'],
          order: 'story',
          switches: ['movies', 'tv'],
        }),
      ],
      'marvel-pace-ticks-2026-12-23.json',
    )
    fireEvent.change(screen.getByTestId('load-file'), { target: { files: [file] } })
    const status = screen.getByRole('status')
    expect(
      await within(status).findByText(
        'Loaded 2 ticks from "marvel-pace-ticks-2026-12-23.json", saved on 23 December 2026. 1 of them didn\'t match this list and was left out.',
      ),
    ).toBeInTheDocument()
    expect(stored()).toEqual({ watched: ['thor', 'loki-s1'], order: 'story', switches: ['movies', 'tv'] })
  })
})

describe('the gems', () => {
  const gems = () => within(screen.getByRole('list', { name: 'How full each part is' })).getAllByRole('listitem')
  const says = () => gems().map((g) => g.textContent)
  const phase1 = marvelList.release
    .find((s) => s.id === 'phase-1')!
    .items.filter((t) => t.group === 'studios-movie')
    .map((t) => t.id)

  it('one for each phase, with a dot for each title and a link to it', () => {
    renderWith({ watched: phase1.slice(0, 2) })
    expect(says()).toEqual([
      'Phase 12 of 6',
      'Phase 20 of 6',
      'Phase 30 of 11',
      expect.stringMatching(/^Phase 40 of/),
      expect.stringMatching(/^Phase 50 of/),
      expect.stringMatching(/^Phase 60 of/),
    ])
    expect(within(gems()[0]).getByRole('link')).toHaveAttribute('href', '#phase-1')
    expect([...gems()[0].querySelectorAll('.titles i')].map((i) => i.className)).toEqual([
      'on',
      'on',
      'next',
      '',
      '',
      '',
    ])
  })

  it('the colour rises with each tick, up to the top', () => {
    renderWith({ watched: phase1.slice(0, 3) })
    const level = () => Number(gems()[0].querySelector('clipPath rect')!.getAttribute('y'))
    expect(level()).toBe(0) // the gem goes from 60 (empty) to -60 (full)
    phase1.slice(3).forEach((id) => fireEvent.click(document.querySelector(`[data-id="${id}"] button`)!))
    expect(says()[0]).toBe('Phase 16 of 6')
    expect(level()).toBe(-60)
    expect(gems()[0]).toHaveClass('full')
  })

  it('a switch that empties a phase takes its gem away', () => {
    renderWith({ watched: [], switches: ['shows'] }) // the first three phases have only movies
    expect(gems().map((g) => within(g).getByRole('link').getAttribute('href'))).toEqual([
      '#phase-4',
      '#phase-5',
      '#phase-6',
    ])
  })
})
