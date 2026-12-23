// Draws the whole Conan page in a test browser and reads it the same way the old page was read
// for golden.json, for each of the 15 snapshots. Then clicks through the buttons.

import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ConanPace from '../ConanPace'
import { STORAGE_KEY } from '../state'
import golden from './golden.json'

type Saved = { watched: string[]; tags: string[]; movies: string }

function renderWith(s: Saved) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      watched: Object.fromEntries(s.watched.map((k) => [k, true])),
      filter: 'main',
      movies: s.movies,
      tags: s.tags,
    }),
  )
  return render(
    <MemoryRouter>
      <ConanPace />
    </MemoryRouter>,
  )
}

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
/** class names as a set: the old page added and removed them one by one, so their order differs */
const classSet = (s: string | null) => [...new Set((s ?? '').split(/\s+/).filter(Boolean))].sort()

/** The same reading the old page got, with class names as sets */
function snap(root: HTMLElement) {
  const $ = (sel: string) => root.querySelector<HTMLElement>(sel)!
  return {
    buttons: [...root.querySelectorAll<HTMLElement>('.seg button')].map((b) => [
      b.dataset.tag || 'movies:' + b.dataset.movies,
      b.getAttribute('aria-pressed'),
    ]),
    arcs: [...root.querySelectorAll<HTMLElement>('#arcs .arc')].map((a) => ({
      hidden: a.hidden,
      cls: classSet(a.className),
      here: !a.querySelector<HTMLElement>('.here')!.hidden,
      meta: a.querySelector('[data-meta]')!.textContent,
      rows: [...a.querySelectorAll<HTMLElement>('[data-cases] > div')].map(
        (r) =>
          (r.hidden ? 'h' : 's') +
          [...r.querySelectorAll('.ep')].map((b) => (b.getAttribute('aria-pressed') === 'true' ? '1' : '0')).join(''),
      ),
    })),
    track: [...root.querySelectorAll<HTMLElement>('#track li')].map((li) => {
      const a = li.querySelector('a')!
      return {
        hidden: li.hidden,
        cls: classSet(li.getAttribute('class')),
        cur: a.getAttribute('aria-current'),
        title: a.title,
        href: a.getAttribute('href'),
        text: a.textContent,
      }
    }),
    reach: $('#track').style.getPropertyValue('--reach'),
    where: $('#where').innerHTML,
    empty: $('#empty').hidden,
    fill: $('#fill').style.width,
    now: $('.capsule').getAttribute('aria-valuenow'),
    progress: $('#progress-text').textContent,
    sub: $('#progress-sub').textContent,
    next: $('#next-up').hidden ? null : $('#next-up').innerHTML,
  }
}

type View = (typeof golden.states)[keyof typeof golden.states]['view']

function goldenView(v: View) {
  return {
    ...v,
    arcs: v.arcs.map((a) => ({ ...a, cls: classSet(a.cls) })),
    track: v.track.map((t) => ({ ...t, cls: classSet(t.cls) })),
  }
}

afterEach(() => vi.restoreAllMocks())

describe.each(Object.entries(golden.states))('the page in the "%s" snapshot', (_name, g) => {
  it('shows what the old page showed', () => {
    const { container } = renderWith(g.state)
    expect(snap(container)).toEqual(goldenView(g.view))
  })
})

it('draws every row and the extras cards like the old page', () => {
  const { container } = renderWith(golden.states.empty.state)
  const rows = [...container.querySelectorAll<HTMLElement>('#arcs .arc')].map((a) => ({
    id: a.id,
    title: a.querySelector('h2')!.textContent,
    rows: [...a.querySelectorAll<HTMLElement>('[data-cases] > div')].map((r) => ({
      cls: r.className,
      h3: r.querySelector('h3')!.textContent,
      info: r.querySelector('.info')!.textContent,
      time: r.querySelector('.time')!.textContent,
      eps: [...r.querySelectorAll<HTMLElement>('.ep')].map((b) => [
        b.firstChild!.textContent,
        b.getAttribute('aria-label'),
        b.title,
        b.dataset.ep ?? b.dataset.film,
      ]),
    })),
  }))
  expect(rows).toEqual(
    golden.staticRows.map((a) => ({
      id: a.id,
      title: a.title,
      rows: a.rows.map((r) => ({
        cls: r.cls,
        h3: r.h3,
        info: r.info,
        time: r.time,
        eps: r.eps.map((e) => [e.text, e.aria, e.title, e.ep ?? e.film]),
      })),
    })),
  )
  const cards = [...container.querySelectorAll<HTMLElement>('#films .film')].map((f) => ({
    cls: f.className,
    h3: f.querySelector('h3')!.textContent,
    ps: [...f.querySelectorAll('p')].map((p) => p.textContent),
    href: f.querySelector('a')!.getAttribute('href'),
  }))
  expect(cards).toEqual(golden.filmsGrid)
})

describe('clicking', () => {
  const none = { watched: [], tags: golden.states.empty.state.tags, movies: 'story' }

  it('ticks and unticks an episode, and moves Next up', () => {
    renderWith(none)
    const ep1 = screen.getByRole('button', { name: 'Episode 1: Roller Coaster Murder Case. Mark as watched' })
    fireEvent.click(ep1)
    expect(ep1).toHaveAttribute('aria-pressed', 'true')
    expect(stored().watched).toEqual({ 1: true })
    expect(document.getElementById('next-up')!.textContent).toContain('Next up: Episode 2')
    fireEvent.click(ep1)
    expect(stored().watched).toEqual({})
  })

  it('"No movies" hides the extras, and a kind button brings them back with that kind on', () => {
    renderWith(none)
    const noMovies = screen.getByRole('button', { name: 'No movies' })
    fireEvent.click(noMovies)
    expect(stored().movies).toBe('none')
    expect(screen.getByRole('button', { name: 'Movies' })).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'OVAs' }))
    expect(stored().movies).toBe('story')
    expect(stored().tags).toContain('ovas')
    fireEvent.click(screen.getByRole('button', { name: 'Main story' }))
    expect(stored().tags).not.toContain('main')
    fireEvent.click(screen.getByRole('button', { name: 'Turn all on' }))
    expect(stored().tags).toEqual(golden.states.empty.state.tags)
  })

  it('clears every tick after asking', () => {
    renderWith(golden.states.early.state)
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(true)
    fireEvent.click(screen.getByRole('button', { name: 'Clear my ticks' }))
    expect(ask).toHaveBeenCalledWith('Clear all your ticks on this page?')
    expect(stored().watched).toEqual({})
  })

  it('saves a ticks file', () => {
    renderWith(golden.states.early.state)
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test')
    fireEvent.click(screen.getByRole('button', { name: 'Save my ticks to a file' }))
    expect(click).toHaveBeenCalledOnce()
    expect(screen.getByRole('status').textContent).toMatch(
      /^Saved 4 ticks to "conan-pace-ticks-\d{4}-\d{2}-\d{2}\.json"\./,
    )
  })

  it('loads a file saved by the old page, after asking', async () => {
    renderWith(golden.states.early.state)
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const file = new File(
      [
        JSON.stringify({
          page: 'Conan Pace',
          saved: '2026-12-23',
          watched: ['1', '2', 'm1'],
          movies: 'none',
          tags: ['main', 'kid'],
        }),
      ],
      'conan-pace-ticks-2026-12-23.json',
    )
    fireEvent.change(screen.getByTestId('load-file'), { target: { files: [file] } })
    const status = screen.getByRole('status')
    expect(await within(status).findByText(/^Loaded 3 ticks/)).toBeInTheDocument()
    expect(stored()).toEqual({
      watched: { 1: true, 2: true, m1: true },
      filter: 'main',
      movies: 'none',
      tags: ['main', 'kid'],
    })
  })
})
