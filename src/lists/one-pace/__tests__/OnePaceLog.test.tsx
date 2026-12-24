// Draws the whole page in a test browser and compares what it shows with the old page's snapshot.
// Then clicks through the buttons.

import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import OnePaceLog from '../OnePaceLog'
import { onePaceList as list } from '../model'
import { STORAGE_KEY } from '../state'
import golden from './golden.json'

function renderWith(ids: string[], sw: { t?: number; f?: number; m?: number } = {}) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ watched: ids, showTitles: !!sw.t, showFiller: !!sw.f, showFilms: !!sw.m }),
  )
  return render(
    <MemoryRouter>
      <OnePaceLog />
    </MemoryRouter>,
  )
}

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
const classSet = (s: string) => [...new Set(s.split(/\s+/).filter(Boolean))].sort()

afterEach(() => vi.restoreAllMocks())

describe.each(golden.states.map((s) => [s.name, s] as const))('the page with the "%s" ticks', (_name, s) => {
  it('shows what the old page showed', () => {
    const { container } = renderWith(s.ids, s.sw)
    const $ = (sel: string) => container.querySelector(sel)!

    expect(screen.getByTestId('progress').innerHTML).toBe(s.progressHtml)
    expect($('.next-arc').textContent).toBe(s.nextArc)
    expect($('.next-title').textContent).toBe(s.nextTitle)
    expect($('.next-meta').textContent).toBe(s.nextMeta)
    expect($('.chart p').innerHTML).toBe(s.voyageHtml)
    expect(screen.getByRole('button', { name: 'Watched it' })).toHaveProperty('disabled', s.nextDoneDisabled)

    const page = $('.op-page')
    expect(page.classList.contains('hide-filler')).toBe(s.bodyClass.includes('hide-filler'))
    expect(page.classList.contains('hide-films')).toBe(s.bodyClass.includes('hide-films'))

    const cards = [...container.querySelectorAll('details.arc')]
    // an island for each arc that shows: the switches take filler and movies off the chart
    const shown = golden.stat.arcs.filter((a) => (s.sw.f || !a.filler) && (s.sw.m || !a.movies))
    const islands = within(screen.getByRole('navigation', { name: 'Arcs' })).getAllByRole('button')
    expect(islands).toHaveLength(shown.length)
    expect(cards).toHaveLength(golden.stat.arcs.length)
    golden.stat.arcs.forEach((a, k) => {
      const [b, span, , stopCls, stopAria, here] = s.counts[k].split('|')
      expect(cards[k].id).toBe(a.id)
      expect(cards[k].querySelector('.arc-count b')!.textContent).toBe(b)
      expect(cards[k].querySelector('.arc-count span')!.textContent).toBe(span)
      expect(classSet(cards[k].className)).toEqual(
        classSet(a.cls.replace(/\bdone-arc\b/, '') + ' ' + s.counts[k].split('|')[6]),
      )
      expect(!!cards[k].querySelector('.here-flag')).toBe(here === 'here')
      const island = islands[shown.indexOf(a)]
      if (!island) return
      const was = classSet(stopCls)
      const state = ['done', 'here', 'part'].find((c) => was.includes(c)) ?? 'far'
      // not "part": that is a row in the list, with a style of its own
      expect(island.parentElement!.className).toBe(state === 'part' ? 'begun' : state)
      expect(island).toHaveAccessibleName(stopAria)
      expect(island.title).toBe(a.stopTitle)
      // the name of an island you haven't reached stays off the chart
      const name = state === 'done' || state === 'here' ? a.title.replace(/^.*\.\.\. /, '') : ''
      expect(island.textContent).toBe(a.stopText + name)
      expect(!!island.parentElement!.querySelector('.ship')).toBe(here === 'here')
    })

    const titles = [...container.querySelectorAll('.pt')]
    expect(titles.map((t) => (t.classList.contains('hidden') ? '0' : '1')).join('')).toBe(s.titlesShown)
  })
})

describe('using the page', () => {
  it('ticks the next part with "Watched it" and saves it', () => {
    renderWith(golden.states[1].ids) // six ticks: next is Orange Town part 3
    fireEvent.click(screen.getByRole('button', { name: 'Watched it' }))
    expect(screen.getByTestId('progress').textContent).toMatch(/^7 of 576 watched/)
    expect(stored().watched).toContain('orange-town-03')
    expect(screen.getByRole('button', { name: 'Orange Town, Part 3: watched' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('unticks a part when you press its tick again', () => {
    renderWith(golden.states[1].ids)
    fireEvent.click(screen.getByRole('button', { name: 'Orange Town, Part 2: watched' }))
    expect(screen.getByTestId('progress').textContent).toMatch(/^5 of 576 watched/)
    expect(document.querySelector('.next-title')!.textContent).toBe('Part 2: Treasure')
  })

  it('remembers the switches', () => {
    renderWith([])
    const films = screen.getByRole('button', { name: 'Show movies and specials' })
    fireEvent.click(films)
    expect(films).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('.op-page')!.classList.contains('hide-films')).toBe(false)
    expect(stored().showFilms).toBe(true)
  })

  it('ticks everything up to the chosen part', () => {
    renderWith([])
    fireEvent.change(screen.getByLabelText("I've watched up to"), { target: { value: 'gaimon' } })
    fireEvent.click(screen.getByRole('button', { name: 'Tick all up to there' }))
    // Gaimon's first part: everything before it is ticked too
    const gaimonFirst = list.arcs.find((a) => a.slug === 'gaimon')!.items[0]
    expect(stored().watched).toHaveLength(gaimonFirst.i! + 1)
  })

  it('clears every tick only after you say yes', () => {
    renderWith(golden.states[1].ids)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: 'Clear all ticks' }))
    expect(stored().watched).toHaveLength(6)
    fireEvent.click(screen.getByRole('button', { name: 'Clear all ticks' }))
    expect(stored().watched).toHaveLength(0)
    expect(confirm).toHaveBeenCalledWith("Clear every tick? This can't be undone.")
  })

  it('saves the ticks to a file', () => {
    renderWith(golden.states[1].ids)
    const blobs: Blob[] = []
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => (blobs.push(b as Blob), 'blob:test'))
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    fireEvent.click(screen.getByRole('button', { name: 'Save my ticks to a file' }))
    expect(click).toHaveBeenCalledOnce()
    expect(blobs).toHaveLength(1)
    expect(screen.getByRole('status').textContent).toMatch(
      /^Saved 6 ticks to "one-pace-log-ticks-\d{4}-\d{2}-\d{2}\.json"\./,
    )
  })

  it('loads ticks from a file, after asking', async () => {
    renderWith(['romance-dawn-01'])
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const file = new File(
      [JSON.stringify({ page: 'One Pace Log', saved: '2026-12-21', watched: golden.states[1].ids, showFilms: true })],
      'one-pace-log-ticks-2026-12-21.json',
    )
    fireEvent.change(screen.getByTestId('load-file'), { target: { files: [file] } })
    const status = screen.getByRole('status')
    await within(status).findByText(/^Loaded 6 ticks/)
    expect(confirm).toHaveBeenCalledWith('Replace your 1 tick with the 6 in this file?')
    expect(status.textContent).toBe(
      'Loaded 6 ticks from "one-pace-log-ticks-2026-12-21.json", saved on 21 December 2026.',
    )
    expect(stored()).toMatchObject({ showFilms: true })
    expect(stored().watched).toEqual(golden.states[1].ids)
    expect(document.querySelector('.next-title')!.textContent).toBe('Part 3: Pirate Buggy "the Clown"')
  })

  it('keeps your ticks when you say no to loading', async () => {
    renderWith(['romance-dawn-01'])
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const file = new File([JSON.stringify({ watched: ['romance-dawn-02'] })], 'ticks.json')
    fireEvent.change(screen.getByTestId('load-file'), { target: { files: [file] } })
    await within(screen.getByRole('status')).findByText('Nothing changed.')
    expect(stored().watched).toEqual(['romance-dawn-01']) // still the old tick
  })
})

describe('the sea chart', () => {
  const chart = () => screen.getByRole('navigation', { name: 'Arcs' })

  it('never writes the name of an island you have not reached', () => {
    renderWith(golden.states[1].ids) // six ticks: in Orange Town
    expect(within(chart()).getByText('Orange Town')).toBeInTheDocument()
    const ahead = list.arcs.slice(2).map((a) => a.title)
    expect(ahead.length).toBeGreaterThan(30)
    for (const name of ahead) expect(within(chart()).queryByText(name)).toBeNull()
  })

  it('the ship sails on with a tick', () => {
    renderWith(golden.states[1].ids)
    const shipAt = () =>
      chart().querySelector('.ship')!.closest('li')!.querySelector('button')!.getAttribute('aria-label')
    expect(shipAt()).toMatch(/^Arc 2: Orange Town/)
    fireEvent.click(screen.getByRole('button', { name: 'Watched it' }))
    expect(shipAt()).toMatch(/^Arc 3:/)
  })

  it('an island opens its card', () => {
    const scrolled = vi.fn()
    Element.prototype.scrollIntoView = function () {
      scrolled(this.id)
    }
    const { container } = renderWith([])
    const card = container.querySelector<HTMLDetailsElement>('#arc-arlong-park')!
    expect(card.open).toBe(false)
    fireEvent.click(within(chart()).getByRole('button', { name: /^Arc 6: Arlong Park/ }))
    expect(card.open).toBe(true)
    expect(scrolled).toHaveBeenCalledWith('arc-arlong-park')
    delete (Element.prototype as Partial<Element>).scrollIntoView
  })
})
