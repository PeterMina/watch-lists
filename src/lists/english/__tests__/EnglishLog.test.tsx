// Draws the whole English Log page in a test browser, with the real list, and clicks through it.

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { writeStored } from '../../../shared/storage'
import EnglishLog from '../EnglishLog'
import { englishList, STORAGE_KEY } from '../state'

const groupOf = (name: string) => englishList.groups.find((g) => g.name === name)!
const panda = groupOf('Kung Fu Panda')
const luca = groupOf('Luca')
const solo = englishList.groups.find((g) => g.lessons.length === 1)!
const ids = (name: string) => groupOf(name).lessons.map((l) => l.id)
const PO = 'Kung Fu Panda, Po Meets His Panda Dad, Sep 2026'

function renderWith(watched?: string[], last = watched?.[watched.length - 1] ?? '') {
  if (watched) localStorage.setItem(STORAGE_KEY, JSON.stringify({ watched, last }))
  return render(
    <MemoryRouter>
      <EnglishLog />
    </MemoryRouter>,
  )
}

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
const nextUp = () => screen.getByRole('region', { name: 'Next up' })
const shelf = (name: string) => screen.getByRole('region', { name })
const namesIn = (el: HTMLElement) =>
  within(el)
    .queryAllByRole('heading', { level: 3 })
    .map((h) => h.querySelector('.name')!.textContent)
const card = (name: string, where: HTMLElement = document.body) =>
  within(where)
    .getAllByRole('heading', { level: 3 })
    .map((h) => within(h).getByRole('button'))
    .find((b) => b.querySelector('.name')!.textContent === name)!
const type = (text: string) =>
  fireEvent.change(screen.getByRole('searchbox', { name: 'Find a movie or series' }), { target: { value: text } })
const filter = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const tab = (name: RegExp) => screen.getByRole('tab', { name })
const openTab = (name: RegExp) => fireEvent.click(tab(name))
const tickBox = (label: string) => screen.getByRole('button', { name: label })
const boxOf = (id: string) => document.getElementById(`lesson-${id}`)!
const lessonsOf = (name: string) => screen.getByRole('list', { name: `${name} lessons` })
const click = (el: HTMLElement) => {
  el.focus() // a real click does this; the test browser's doesn't
  fireEvent.click(el)
}

/** The test browser has no layout. This gives every element a place: how far down the page it starts. */
function layout(place: (el: Element) => number, scrollY = 0) {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const top = place(this) - scrollY
    return { top, bottom: top + 100 } as DOMRect
  })
  return vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the English Log page', () => {
  it('starts with every movie and series closed, and nothing next', () => {
    renderWith()
    expect(screen.getByRole('heading', { level: 1, name: 'English Log' })).toBeInTheDocument()
    expect(within(nextUp()).getByRole('heading', { name: 'Pick a movie or series' })).toBeInTheDocument()
    expect(nextUp()).toHaveTextContent('444 RealLife English lessons from 217 movies and series.')
    expect(screen.queryByRole('heading', { name: 'Watching now' })).toBeNull()
    expect(namesIn(shelf('Movies and series'))).toHaveLength(217)
    expect(screen.queryByRole('list', { name: /lessons/ })).toBeNull()
    expect(tab(/^To watch/)).toHaveTextContent('217')
    expect(tab(/^Watched/)).toHaveTextContent('0')
    expect(
      screen.getByText(/Shorts, and videos that aren't about one movie or series, are left out/),
    ).toBeInTheDocument()
  })

  it('gives every movie and series its own cover, and every lesson its own', () => {
    renderWith()
    const covers = [...shelf('Movies and series').querySelectorAll('img')].map((i) => i.getAttribute('src'))
    expect(covers).toEqual(englishList.groups.map((g) => `https://i.ytimg.com/vi/${g.lessons[0].id}/sddefault.jpg`))
    fireEvent.click(card('Kung Fu Panda'))
    const inside = [...lessonsOf('Kung Fu Panda').querySelectorAll('img')].map((i) => i.getAttribute('src'))
    expect(inside).toEqual(panda.lessons.map((l) => `https://i.ytimg.com/vi/${l.id}/sddefault.jpg`))
  })

  it('a movie you start goes up to Watching now, and Next up shows its next lesson', () => {
    renderWith()
    expect(card('Kung Fu Panda')).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(card('Kung Fu Panda'))
    expect(card('Kung Fu Panda')).toHaveAttribute('aria-expanded', 'true')
    expect(within(lessonsOf('Kung Fu Panda')).getAllByRole('listitem')).toHaveLength(panda.lessons.length)

    click(tickBox(PO))
    expect(tickBox(PO)).toHaveAttribute('aria-pressed', 'true')
    expect(document.activeElement).toBe(tickBox(PO)) // the box moved with its movie, and the keyboard with it
    expect(namesIn(shelf('Watching now'))).toEqual(['Kung Fu Panda'])
    expect(card('Kung Fu Panda', shelf('Watching now'))).toHaveAttribute('aria-expanded', 'true')
    expect(card('Kung Fu Panda', shelf('Watching now'))).toHaveTextContent(
      `1 of ${panda.lessons.length} watched. Next:`,
    )
    expect(namesIn(shelf('Pick something new'))).not.toContain('Kung Fu Panda')
    expect(within(nextUp()).getByRole('heading', { name: 'Next up: Kung Fu Panda' })).toBeInTheDocument()
    expect(nextUp()).toHaveTextContent(`Lesson 2 of ${panda.lessons.length}.`)
    expect(screen.getByText('1 of 444 lessons watched')).toBeInTheDocument()
    expect(stored()).toEqual({ watched: [panda.lessons[0].id], last: panda.lessons[0].id })

    // a wrong tick: undo it right there. The movie goes back to the list when you close it.
    click(tickBox(PO))
    expect(stored().watched).toEqual([])
    expect(document.activeElement).toBe(tickBox(PO))
    expect(within(nextUp()).getByRole('heading', { name: 'Pick a movie or series' })).toBeInTheDocument()
    click(screen.getByRole('button', { name: 'Close Kung Fu Panda' }))
    expect(screen.queryByRole('heading', { name: 'Watching now' })).toBeNull()
    expect(namesIn(shelf('Movies and series'))).toHaveLength(217)
  })

  it('the movie ticked last is first', () => {
    renderWith([panda.lessons[0].id, luca.lessons[0].id])
    expect(namesIn(shelf('Watching now'))).toEqual(['Luca', 'Kung Fu Panda'])
    fireEvent.click(card('Kung Fu Panda'))
    fireEvent.click(boxOf(panda.lessons[1].id))
    expect(namesIn(shelf('Watching now'))).toEqual(['Kung Fu Panda', 'Luca'])
  })

  it('opens one movie at a time, and gives the keyboard back when you close it', () => {
    renderWith()
    fireEvent.click(card('Kung Fu Panda'))
    fireEvent.click(card('Luca'))
    expect(card('Kung Fu Panda')).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getAllByRole('list', { name: /lessons$/ })).toHaveLength(1)
    click(screen.getByRole('button', { name: 'Close Luca' }))
    expect(screen.queryByRole('list', { name: /lessons$/ })).toBeNull()
    expect(document.activeElement).toBe(card('Luca'))
  })

  it("links to RealLife's video, and to the app only when RealLife gives a link", () => {
    renderWith()
    fireEvent.click(card('Kung Fu Panda'))
    const rows = within(lessonsOf('Kung Fu Panda')).getAllByRole('listitem')
    const [first] = panda.lessons
    const video = within(rows[0]).getByRole('link', { name: /^YouTube/ })
    expect(video).toHaveAttribute('href', `https://www.youtube.com/watch?v=${first.id}`)
    expect(video).toHaveAttribute('target', '_blank')
    expect(video).toHaveAttribute('rel', 'noreferrer')
    expect(within(rows[0]).getByRole('link', { name: /^RealLife app/ })).toHaveAttribute('href', first.app)
    const noApp = panda.lessons.findIndex((l) => !l.app)
    expect(within(rows[noApp]).queryByRole('link', { name: /^RealLife app/ })).toBeNull()
  })

  it('Next up: watch it, tick it, and find it in the list from either tab', () => {
    renderWith([panda.lessons[0].id])
    const [, second, third] = panda.lessons
    expect(within(nextUp()).getByRole('link', { name: 'Watch on YouTube' })).toHaveAttribute(
      'href',
      `https://www.youtube.com/watch?v=${second.id}`,
    )
    expect(within(nextUp()).getByRole('link', { name: 'Practice in the RealLife app' })).toHaveAttribute(
      'href',
      second.app,
    )
    fireEvent.click(within(nextUp()).getByRole('button', { name: 'Watched it' }))
    expect(nextUp()).toHaveTextContent(third.scene!)

    openTab(/^Watched/)
    fireEvent.click(within(nextUp()).getByRole('button', { name: 'Show in list' }))
    expect(tab(/^To watch/)).toHaveAttribute('aria-selected', 'true')
    expect(card('Kung Fu Panda')).toHaveAttribute('aria-expanded', 'true')
    expect(document.activeElement).toBe(boxOf(third.id))
    expect(nextUp().closest('.sign')!.querySelector('.still img')!.getAttribute('src')).toContain(third.id)
  })

  it('says when everything is watched', () => {
    renderWith(englishList.groups.flatMap((g) => g.lessons.map((l) => l.id)))
    expect(within(nextUp()).getByRole('heading', { name: 'All done' })).toBeInTheDocument()
    expect(screen.getByText('You started everything in the list.')).toBeInTheDocument()
    openTab(/^Watched/)
    expect(namesIn(shelf('Your ticket stubs'))).toHaveLength(217)
  })
})

describe('finishing a movie', () => {
  it('keeps it open where it is, so a wrong tick can be undone, and moves it when you close it', () => {
    renderWith()
    const { name } = solo
    const box = () => boxOf(solo.lessons[0].id)
    fireEvent.click(card(name))
    click(box())
    expect(tab(/^To watch/)).toHaveTextContent('216')
    expect(tab(/^Watched/)).toHaveTextContent('1')
    expect(nextUp()).toHaveTextContent(`You finished ${name}. Pick what to watch next below.`)
    expect(card(name)).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(/Its ticket is in Watched\.$/)).toBeInTheDocument()
    expect(document.activeElement).toBe(box())

    click(box())
    expect(tab(/^Watched/)).toHaveTextContent('0')
    click(box())
    const all = namesIn(shelf('Pick something new'))
    click(screen.getByRole('button', { name: `Close ${name}` }))
    expect(card(name)).toBeUndefined()
    expect(document.activeElement).toBe(card(all[all.indexOf(name) + 1]!)) // the one that takes its place
    openTab(/^Watched/)
    expect(namesIn(shelf('Your ticket stubs'))).toEqual([name])
  })

  it('the Watched tab: open a ticket, untick a lesson, and it is back in To watch', () => {
    renderWith(ids('Luca'))
    expect(tab(/^To watch/)).toHaveAttribute('aria-selected', 'true')
    openTab(/^Watched/)
    expect(screen.queryByRole('searchbox')).toBeNull()
    fireEvent.click(card('Luca'))
    click(boxOf(luca.lessons[1].id))
    expect(screen.getByText(/It’s back in To watch\.$/)).toBeInTheDocument()
    expect(boxOf(luca.lessons[1].id)).toHaveAttribute('aria-pressed', 'false')
    expect(tab(/^Watched/)).toHaveTextContent('0')
    openTab(/^To watch/)
    expect(namesIn(shelf('Watching now'))).toEqual(['Luca'])
    openTab(/^Watched/)
    expect(screen.getByText(/No tickets yet/)).toBeInTheDocument()
  })

  it('moves between the tabs with the arrow keys', () => {
    renderWith()
    tab(/^To watch/).focus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
    expect(tab(/^Watched/)).toHaveAttribute('aria-selected', 'true')
    expect(document.activeElement).toBe(tab(/^Watched/))
    expect(tab(/^To watch/)).toHaveAttribute('tabindex', '-1')
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(tab(/^To watch/))
    expect(screen.getByRole('tabpanel', { name: /^To watch/ })).toBeInTheDocument()
  })
})

describe('keeping your place', () => {
  const first = panda.lessons[0].id
  /** Watching now sits at 500, the new ones at 900. Starting a movie adds Watching now, 400 px high. */
  const places = (el: Element) => {
    const started = !!document.getElementById('now')
    if (el.tagName === 'MAIN') return 500
    if (el.closest('#now')) return 520
    return started ? 1700 : 1300
  }

  it('the box you tick stays under your finger when its movie goes to the top', () => {
    renderWith()
    fireEvent.click(card('Kung Fu Panda'))
    const scrollBy = layout(places, 1000)
    click(boxOf(first))
    expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 520 - 1300, behavior: 'instant' })
    click(boxOf(panda.lessons[1].id))
    expect(scrollBy).toHaveBeenCalledTimes(1) // nothing moved, so no scroll
  })

  it('ticks from the account do not move what you are reading', () => {
    renderWith()
    const scrollBy = layout(places, 1000)
    act(() => writeStored(STORAGE_KEY, { watched: [first], last: first }, 'cloud'))
    expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 400, behavior: 'instant' })
  })

  it('ticks from the account do not move the lessons you are reading, whatever happens to the rows around them', () => {
    renderWith()
    fireEvent.click(card('The Lion King'))
    // Rows of four, with the open movie's lessons under the first row. You have scrolled down to the lessons.
    const rows = (el: Element) => {
      const down = document.getElementById('now') ? 400 : 0
      if (el.tagName === 'MAIN') return 500
      if (el.closest('#now')) return 520
      if (el.matches('.tick')) return 1100 + down
      const i = [...document.querySelectorAll('.pick h3 button')].indexOf(el)
      return (i < 4 ? 800 : 2000) + down
    }
    const scrollBy = layout(rows, 1000)
    // Kung Fu Panda leaves the list, so the first movie under the lessons moves up to the row above them
    act(() => writeStored(STORAGE_KEY, { watched: [first], last: first }, 'cloud'))
    expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 400, behavior: 'instant' })
  })

  it('ticks from the account never take the keyboard, and forget what you clicked before', () => {
    renderWith()
    fireEvent.click(card('The Lion King'))
    ;(document.activeElement as HTMLElement).blur()
    const scrollBy = layout(places, 0)
    act(() => writeStored(STORAGE_KEY, { watched: [first], last: first }, 'cloud'))
    expect(scrollBy).not.toHaveBeenCalled() // The Lion King moved down, but that click is long done
    layout(places, 1000) // now scrolled into the list, where the page does hold what you see
    act(() => writeStored(STORAGE_KEY, { watched: [], last: '' }, 'cloud'))
    expect(scrollBy).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(document.body)
  })

  it('closing the only ticket, when it went back to To watch, takes the keyboard to the tab', () => {
    renderWith(ids('Luca'))
    openTab(/^Watched/)
    fireEvent.click(card('Luca'))
    click(boxOf(luca.lessons[0].id))
    click(screen.getByRole('button', { name: 'Close Luca' }))
    expect(screen.getByText(/No tickets yet/)).toBeInTheDocument()
    expect(document.activeElement).toBe(tab(/^Watched/))
  })

  it('and do not close or move the movie you have open', () => {
    renderWith()
    fireEvent.click(card('Kung Fu Panda'))
    act(() => writeStored(STORAGE_KEY, { watched: [first], last: first }, 'cloud'))
    expect(boxOf(first)).toHaveAttribute('aria-pressed', 'true')
    expect(card('Kung Fu Panda', shelf('Pick something new'))).toHaveAttribute('aria-expanded', 'true')
    act(() => writeStored(STORAGE_KEY, { watched: ids('Kung Fu Panda'), last: first }, 'cloud'))
    expect(card('Kung Fu Panda', shelf('Pick something new'))).toHaveAttribute('aria-expanded', 'true')
  })

  it('at the top of the page they do not scroll', () => {
    renderWith()
    const scrollBy = layout(places, 0)
    act(() => writeStored(STORAGE_KEY, { watched: [first], last: first }, 'cloud'))
    expect(scrollBy).not.toHaveBeenCalled()
  })
})

describe('searching', () => {
  const found = () => namesIn(shelf('Found'))

  it('searches, filters, and is honest about what is not there', () => {
    renderWith()
    type('iron man')
    expect(found()).toEqual(['Iron Man'])

    filter('Series')
    expect(screen.getByText('Nothing in Series for “iron man”. In the whole list:')).toBeInTheDocument()
    expect(found()).toEqual(['Iron Man'])

    filter('All')
    type('captain marvel')
    expect(
      screen.getByText('No “captain marvel” lesson found on RealLife’s YouTube channel. These are close:'),
    ).toBeInTheDocument()
    expect(found()).toHaveLength(12)

    type('')
    fireEvent.click(card('Luca'))
    type('iron man') // what you see changes, so the open one closes
    type('')
    expect(card('Luca')).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(card('Luca'))
    filter('Marvel')
    filter('All')
    expect(card('Luca')).toHaveAttribute('aria-expanded', 'false')
    filter('Marvel')
    expect(screen.getByRole('button', { name: 'Marvel' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('12 movies and series, 23 lessons.')).toBeInTheDocument()
  })

  it('finds started and finished ones too, and each lesson has one box', () => {
    renderWith([...ids('Luca'), panda.lessons[0].id])
    type('luca')
    expect(found()).toEqual(['Luca'])
    expect(card('Luca')).toHaveTextContent('Movie, watched')

    type('kung fu panda')
    const second = panda.lessons[1].id
    const boxes = () => document.querySelectorAll(`[id="lesson-${second}"]`)
    fireEvent.click(card('Kung Fu Panda', shelf('Found')))
    expect(boxes()).toHaveLength(1)
    click(boxes()[0] as HTMLElement)
    expect(boxes()).toHaveLength(1)
    expect(shelf('Found')).toContainElement(boxes()[0] as HTMLElement) // it stays in the results
    expect(card('Kung Fu Panda', shelf('Watching now'))).toHaveTextContent(`2 of ${panda.lessons.length} watched`)
    fireEvent.click(card('Kung Fu Panda', shelf('Watching now')))
    expect(boxes()).toHaveLength(1)
    expect(shelf('Watching now')).toContainElement(boxes()[0] as HTMLElement)
  })

  it('a filter counts only what is new, and a movie you start still goes up', () => {
    renderWith()
    filter('Marvel')
    fireEvent.click(card('Iron Man'))
    click(boxOf(ids('Iron Man')[0]))
    expect(screen.getByText(/^11 movies and series, /)).toBeInTheDocument()
    expect(document.querySelectorAll(`[id="lesson-${ids('Iron Man')[0]}"]`)).toHaveLength(1)
  })
})

describe('saving, loading and clearing', () => {
  const load = (data: unknown, name = 'ticks.json') =>
    fireEvent.change(screen.getByTestId('load-file'), { target: { files: [new File([JSON.stringify(data)], name)] } })

  it('loads a ticks file, after asking when there are ticks already', async () => {
    renderWith([panda.lessons[0].id])
    const [a] = ids('Luca')
    const b = ids('Iron Man')[0]
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    load({ page: 'English Log', saved: '2026-12-23', watched: [a, b], last: a })
    await screen.findByText('Nothing changed.')
    expect(stored().watched).toEqual([panda.lessons[0].id])
    load({ page: 'English Log', saved: '2026-12-23', watched: [a, b], last: a })
    await screen.findByText('Loaded 2 ticks from "ticks.json", saved on 23 December 2026.')
    expect(confirm).toHaveBeenLastCalledWith('Replace your 1 tick with the 2 in this file?')
    expect(stored()).toEqual({ watched: [a, b], last: a })
    expect(within(nextUp()).getByRole('heading', { name: 'Next up: Luca' })).toBeInTheDocument()
  })

  it('refuses a log file from the old page, and changes nothing', async () => {
    renderWith([panda.lessons[0].id])
    load({ page: 'English Log', saved: '2026-12-23', entries: [{ id: 'a', name: 'Friends' }] }, 'old.json')
    await screen.findByText(`"old.json" isn't a ticks file from this page. Nothing changed.`)
    expect(stored().watched).toEqual([panda.lessons[0].id])
  })

  it('clears the ticks, only after asking', async () => {
    renderWith([panda.lessons[0].id])
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    const clear = screen.getByRole('button', { name: 'Clear my ticks' })
    fireEvent.click(clear)
    expect(stored().watched).toHaveLength(1)
    fireEvent.click(clear)
    expect(confirm).toHaveBeenLastCalledWith('Clear all your ticks on this page?')
    await waitFor(() => expect(stored()).toEqual({ watched: [], last: '' }))
    expect(within(nextUp()).getByRole('heading', { name: 'Pick a movie or series' })).toBeInTheDocument()
  })
})

it('the room takes the light of the film you watch next', () => {
  renderWith([panda.lessons[0].id])
  const covers = (where: string) => [...document.querySelectorAll<HTMLImageElement>(`${where} img`)].map((i) => i.src)
  const next = panda.lessons[1].id
  for (const where of ['.still', '.light', '.spill']) expect(covers(where)).toEqual([expect.stringContaining(next)])
  fireEvent.click(within(nextUp()).getByRole('button', { name: 'Watched it' }))
  for (const where of ['.still', '.light', '.spill'])
    expect(covers(where)).toEqual([expect.stringContaining(panda.lessons[2].id)])
})
