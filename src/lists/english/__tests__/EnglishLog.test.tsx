// Draws the whole English Log page in a test browser: adding things, ticking, changing and saving.

import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import EnglishLog from '../EnglishLog'
import type { Entry } from '../model'
import { STORAGE_KEY } from '../state'

const friends: Entry = {
  id: 'f1',
  kind: 'series',
  name: 'Friends',
  seasons: [3, 2],
  where: 'Netflix',
  watched: ['1-1'],
  ticked: 100,
  color: 0,
}
const lessons: Entry = {
  ...friends,
  id: 'l1',
  kind: 'lessons',
  name: 'TV lessons',
  seasons: [4],
  where: '',
  watched: [],
  ticked: 0,
}

function renderWith(entries?: Entry[]) {
  if (entries) localStorage.setItem(STORAGE_KEY, JSON.stringify({ entries }))
  return render(
    <MemoryRouter>
      <EnglishLog />
    </MemoryRouter>,
  )
}

const stored = (): Entry[] => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{"entries":[]}').entries
const nextUp = () => screen.getByRole('region', { name: 'Next up' })
const addBox = () => screen.getByRole('region', { name: 'Add to my log' })
const type = (label: string, value: string, scope = addBox()) =>
  fireEvent.change(within(scope).getByLabelText(label), { target: { value } })
const card = (name: string) => screen.getByRole('article', { name })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the English Log page', () => {
  it('starts empty, with the Add box open', () => {
    renderWith()
    expect(screen.getByRole('heading', { level: 1, name: 'English Log' })).toBeInTheDocument()
    expect(within(nextUp()).getByRole('heading', { name: 'Nothing yet' })).toBeInTheDocument()
    expect(within(addBox()).queryByRole('button', { name: 'Cancel' })).toBeNull()
    expect(within(addBox()).getByRole('button', { name: 'Series' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('adds a series, ticking what you already watched', () => {
    renderWith()
    type('Name', ' Friends ')
    type('Episodes in each season', '3, 2')
    type('Where I watch it', 'Netflix')
    type('Up to season', '1')
    type('episode', '2')
    fireEvent.click(screen.getByRole('button', { name: 'Add it' }))

    expect(stored()).toMatchObject([{ name: 'Friends', seasons: [3, 2], where: 'Netflix', watched: ['1-1', '1-2'] }])
    expect(within(card('Friends')).getByText('2 of 5 watched')).toBeInTheDocument()
    expect(within(card('Friends')).getByText('Series, 2 seasons, 5 episodes. On Netflix.')).toBeInTheDocument()
    expect(within(nextUp()).getByText('Season 1, episode 3. On Netflix.')).toBeInTheDocument()
    expect(screen.getByText('2 of 5 watched.')).toBeInTheDocument()
    // the box closes, and opens again from its button
    expect(screen.queryByRole('region', { name: 'Add to my log' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Add to my log' }))
    expect(within(addBox()).getByLabelText('Name')).toHaveValue('')
  })

  it('says what to fix and saves nothing', () => {
    renderWith()
    type('Episodes in each season', '24')
    fireEvent.click(screen.getByRole('button', { name: 'Add it' }))
    const name = within(addBox()).getByLabelText('Name')
    expect(within(addBox()).getByText('Type a name.')).toBeInTheDocument()
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveFocus()
    type('Name', 'Friends')
    type('Episodes in each season', '24, twenty')
    fireEvent.click(screen.getByRole('button', { name: 'Add it' }))
    expect(within(addBox()).getByText(/like 24, 24, 25\.$/)).toBeInTheDocument()
    expect(stored()).toEqual([])
  })

  it('adds a movie you watched, which goes under Finished', () => {
    renderWith()
    fireEvent.click(screen.getByRole('button', { name: 'Movie' }))
    expect(within(addBox()).queryByLabelText('Episodes in each season')).toBeNull()
    type('Name', 'Forrest Gump')
    fireEvent.click(within(addBox()).getByLabelText("I've watched it"))
    fireEvent.click(screen.getByRole('button', { name: 'Add it' }))
    const finished = screen.getByRole('region', { name: 'Finished' })
    expect(within(finished).getByRole('button', { name: 'Forrest Gump, watched' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(nextUp()).getByRole('heading', { name: 'All done' })).toBeInTheDocument()
  })

  it('adds RealLife lessons', () => {
    renderWith()
    fireEvent.click(screen.getByRole('button', { name: 'RealLife lessons' }))
    expect(within(addBox()).queryByLabelText('Where I watch it')).toBeNull()
    type('Name', 'TV lessons')
    type('How many lessons', '12')
    type('Up to lesson', '6')
    fireEvent.click(screen.getByRole('button', { name: 'Add it' }))
    expect(within(card('TV lessons')).getByText('RealLife lessons, 12 lessons. In the RealLife app.')).toBeVisible()
    expect(within(card('TV lessons')).getByText('6 of 12 watched')).toBeInTheDocument()
    expect(within(nextUp()).getByText('Lesson 7. In the RealLife app.')).toBeInTheDocument()
  })

  it('ticks episodes, and Next up follows what you watched last', () => {
    renderWith([friends, lessons])
    expect(within(nextUp()).getByRole('heading', { name: 'Friends' })).toBeInTheDocument()

    const lesson2 = screen.getByRole('button', { name: 'TV lessons, lesson 2, watched' })
    fireEvent.click(lesson2)
    expect(lesson2).toHaveAttribute('aria-pressed', 'true')
    expect(within(nextUp()).getByText('Lesson 3. In the RealLife app.')).toBeInTheDocument()

    fireEvent.click(within(nextUp()).getByRole('button', { name: 'Watched it' }))
    expect(stored()[1].watched).toEqual(['1-2', '1-3'])
    expect(within(nextUp()).getByText('Lesson 4. In the RealLife app.')).toBeInTheDocument()

    fireEvent.click(lesson2)
    expect(stored()[1].watched).toEqual(['1-3'])
  })

  it('opens the season Next up is in, and shows the others on request', () => {
    renderWith([{ ...friends, watched: ['1-1', '1-2', '1-3'] }])
    const c = card('Friends')
    expect(within(c).getByText('Season 2')).toBeInTheDocument()
    expect(within(c).queryByText('Season 1')).toBeNull()
    fireEvent.click(within(c).getByRole('button', { name: 'Show season 1' }))
    expect(within(c).getByText('Season 1')).toBeInTheDocument()
    expect(within(c).getAllByRole('button', { pressed: true })).toHaveLength(3)
  })

  it('changes an entry and keeps the ticks that still fit', () => {
    renderWith([{ ...friends, watched: ['1-1', '1-3'] }])
    fireEvent.click(within(card('Friends')).getByRole('button', { name: 'Change' }))
    const c = card('Friends')
    expect(within(c).getByLabelText('Name')).toHaveValue('Friends')
    expect(within(c).queryByLabelText('Up to season')).toBeNull()
    type('Episodes in each season', '2, 2', c)
    type('Name', 'Friends (US)', c)
    fireEvent.click(within(c).getByRole('button', { name: 'Save changes' }))
    expect(stored()).toMatchObject([{ name: 'Friends (US)', seasons: [2, 2], watched: ['1-1'] }])
    expect(within(card('Friends (US)')).getByText('Series, 2 seasons, 4 episodes. On Netflix.')).toBeInTheDocument()
  })

  it('removes an entry after asking', () => {
    renderWith([friends, lessons])
    const ask = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    fireEvent.click(within(card('Friends')).getByRole('button', { name: 'Remove' }))
    expect(stored()).toHaveLength(2)
    fireEvent.click(within(card('Friends')).getByRole('button', { name: 'Remove' }))
    expect(ask).toHaveBeenLastCalledWith('Remove Friends from your log? Its 1 tick will go too.')
    expect(stored().map((e) => e.id)).toEqual(['l1'])
  })

  it('saves the log to a file, loads one, and clears it', async () => {
    renderWith([friends])
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test')
    fireEvent.click(screen.getByRole('button', { name: 'Save my log to a file' }))
    expect(click).toHaveBeenCalledOnce()
    expect(screen.getByRole('status').textContent).toMatch(/^Saved 1 thing to "english-log-\d{4}-\d{2}-\d{2}\.json"\./)

    const ask = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const file = new File(
      [JSON.stringify({ page: 'English Log', saved: '2026-12-23', entries: [lessons, { id: 'bad' }] })],
      'english-log-2026-12-23.json',
    )
    fireEvent.change(screen.getByTestId('load-file'), { target: { files: [file] } })
    expect(
      await screen.findByText(
        'Loaded 1 thing from "english-log-2026-12-23.json", saved on 23 December 2026. 1 of them couldn\'t be read and was left out.',
      ),
    ).toBeInTheDocument()
    expect(ask).toHaveBeenCalledWith('Replace the 1 thing in your log with the 1 in this file?')
    expect(stored().map((e) => e.id)).toEqual(['l1'])

    fireEvent.click(screen.getByRole('button', { name: 'Clear my log' }))
    expect(ask).toHaveBeenLastCalledWith('Clear your whole log? This removes 1 thing and every tick.')
    expect(stored()).toEqual([])
    expect(within(nextUp()).getByRole('heading', { name: 'Nothing yet' })).toBeInTheDocument()
  })
})
