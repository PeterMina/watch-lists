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

/** What "Next up" says: which one, its title, and the link to its arc */
function nextFacts(box: HTMLElement | null, label: string, title: string) {
  if (!box) return null
  const a = box.querySelector('a')!
  return [
    box.querySelector(label)!.textContent,
    box.querySelector(title)!.textContent,
    a.getAttribute('href'),
    a.textContent,
  ]
}

/** The old page said it in one line: "Next up: <b>Episode 7</b>, Its Title. <a>Go to arc 1</a>" */
function oldNext(html: string | null) {
  if (!html) return null
  const box = document.createElement('div')
  box.innerHTML = html.replace(/<\/b>, (.*)\. <a/, '</b><i>$1</i><a')
  return nextFacts(box, 'b', 'i')
}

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
    next: nextFacts($('#next-up'), '.file-ep', '.file-case'),
  }
}

type View = (typeof golden.states)[keyof typeof golden.states]['view']

function goldenView(v: View) {
  return {
    ...v,
    next: oldNext(v.next),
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
    expect(document.getElementById('next-up')!.textContent).toMatch(/^Next upEpisode 2/)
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

describe('the board', () => {
  const pics = () => within(screen.getByRole('list', { name: 'Arcs on the board' })).getAllByRole('link')
  const tags = golden.states.empty.state.tags
  const everything = golden.states.all.state.watched

  it('has a picture for each arc that goes to it, and a question mark on the ones you have not started', () => {
    renderWith({ watched: ['1'], tags, movies: 'story' })
    expect(pics()).toHaveLength(13)
    expect(pics().map((a) => a.getAttribute('href'))).toEqual(pics().map((_, i) => `#arc-${i + 1}`))
    expect(pics()[0]).toHaveAccessibleName(/^Arc 1: Shrunk\. 1 of \d+ episodes$/)
    expect(pics().map((a) => a.textContent!.startsWith('?'))).toEqual(pics().map((_, i) => i > 0))
    expect(screen.queryByText('Solved')).toBeNull()
  })

  it('stamps an arc when its last episode is ticked, and the string goes on to the next', () => {
    const arc = (n: number) => document.getElementById(`arc-${n}`)!
    const strings = () => document.querySelectorAll('.string path.on').length
    renderWith({ watched: [], tags, movies: 'none' })
    const boxes = [...arc(1).querySelectorAll<HTMLElement>('.ep')]
    boxes.slice(0, -1).forEach((b) => fireEvent.click(b))
    expect([screen.queryByText('Solved'), strings()]).toEqual([null, 0])
    fireEvent.click(boxes.at(-1)!)
    expect(within(pics()[0]).getByText('Solved')).toBeInTheDocument()
    expect(screen.getAllByText('Solved')).toHaveLength(1)
    expect(strings()).toBe(1)
  })

  it('counts the extras too: with only those showing, an arc is solved when its last one is ticked', () => {
    renderWith({ watched: [], tags: ['movies', 'ovas', 'specials', 'spinoffs'], movies: 'story' })
    const marks = () => pics().map((a) => a.textContent!.startsWith('?'))
    const first = document.getElementById('arc-1')!
    const boxes = [...first.querySelectorAll<HTMLElement>('[data-film]')]
    expect(boxes.length).toBeGreaterThan(1)
    boxes.slice(0, -1).forEach((b) => fireEvent.click(b))
    expect(marks()[0]).toBe(false)
    expect(within(pics()[0]).queryByText('Solved')).toBeNull()
    expect(pics()[0]).toHaveAccessibleName(`Arc 1: Shrunk. ${boxes.length - 1} of ${boxes.length} movies and extras`)
    fireEvent.click(boxes.at(-1)!)
    expect(within(pics()[0]).getByText('Solved')).toBeInTheDocument()
  })

  it('is all stamps when you have watched everything, with no file for a next one', () => {
    renderWith({ watched: everything, tags, movies: 'all' })
    expect(screen.getAllByText('Solved')).toHaveLength(13)
    expect(document.querySelectorAll('.string path:not(.on)')).toHaveLength(0)
    expect(document.getElementById('next-up')).toBeNull()
  })
})
