// Draws the whole English Log page in a test browser, with the real list, and clicks through it.

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { writeStored } from '../../../shared/storage'
import EnglishLog from '../EnglishLog'
import { englishList, STORAGE_KEY } from '../state'

const groupOf = (name: string) => englishList.groups.find((g) => g.name === name)!
const panda = groupOf('Kung Fu Panda')
const ids = (name: string) => groupOf(name).lessons.map((l) => l.id)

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
const header = (name: string) =>
  within(screen.getByRole('heading', { level: 3, name: new RegExp(`^${name}`) })).getByRole('button')
const names = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.querySelector('.name')!.textContent)
const type = (text: string) =>
  fireEvent.change(screen.getByRole('searchbox', { name: 'Find a movie or series' }), { target: { value: text } })
const filter = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const tickBox = (label: string) => screen.getByRole('button', { name: label })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the English Log page', () => {
  it('starts with every movie and series closed, and nothing next', () => {
    renderWith()
    expect(screen.getByRole('heading', { level: 1, name: 'English Log' })).toBeInTheDocument()
    expect(screen.getByText(/444 lessons from 217 movies and series/)).toBeInTheDocument()
    expect(within(nextUp()).getByRole('heading', { name: 'Pick a movie or series' })).toBeInTheDocument()
    expect(names()).toHaveLength(217)
    expect(screen.queryByRole('list', { name: /lessons/ })).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'More than one lesson' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'One lesson' })).toBeInTheDocument()
    expect(
      screen.getByText(/Shorts, and videos that aren't about one movie or series, are left out/),
    ).toBeInTheDocument()
  })

  it('opens a movie, ticks a lesson and shows the next one', () => {
    renderWith()
    expect(header('Kung Fu Panda')).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(header('Kung Fu Panda'))
    expect(header('Kung Fu Panda')).toHaveAttribute('aria-expanded', 'true')
    const lessons = within(screen.getByRole('list', { name: 'Kung Fu Panda lessons' })).getAllByRole('listitem')
    expect(lessons).toHaveLength(panda.lessons.length)

    fireEvent.click(tickBox('Kung Fu Panda, Po Meets His Panda Dad, Sep 2026'))
    expect(tickBox('Kung Fu Panda, Po Meets His Panda Dad, Sep 2026')).toHaveAttribute('aria-pressed', 'true')
    expect(within(nextUp()).getByRole('heading', { name: 'Kung Fu Panda' })).toBeInTheDocument()
    expect(nextUp()).toHaveTextContent(`Lesson 2 of ${panda.lessons.length}.`)
    expect(header('Kung Fu Panda')).toHaveTextContent(`1 of ${panda.lessons.length} watched`)
    expect(screen.getByText('1 of 444 lessons watched. You started 1 of 217 movies and series.')).toBeInTheDocument()
    expect(stored()).toEqual({ watched: [panda.lessons[0].id], last: panda.lessons[0].id })

    fireEvent.click(tickBox('Kung Fu Panda, Po Meets His Panda Dad, Sep 2026'))
    expect(stored().watched).toEqual([])
    expect(within(nextUp()).getByRole('heading', { name: 'Pick a movie or series' })).toBeInTheDocument()
  })

  it('keeps the box you ticked under your finger when Next up gets taller', () => {
    renderWith()
    fireEvent.click(header('Kung Fu Panda'))
    // the test browser has no layout: say the list sits 130 px lower once there is progress to show
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ top: document.getElementById('progress') ? 430 : 300 }) as DOMRect,
    )
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    const box = () => tickBox('Kung Fu Panda, Po Meets His Panda Dad, Sep 2026')
    fireEvent.click(box())
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 130, behavior: 'instant' })
    fireEvent.click(tickBox('Kung Fu Panda, It’s Training Time!, Jun 2026'))
    expect(scrollBy).toHaveBeenCalledTimes(1) // nothing moved, so no scroll
    fireEvent.click(tickBox('Kung Fu Panda, It’s Training Time!, Jun 2026'))
    fireEvent.click(box())
    expect(scrollBy).toHaveBeenLastCalledWith({ top: -130, behavior: 'instant' })
  })

  it('keeps your place in the list when ticks arrive from the account', () => {
    renderWith()
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(900)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ top: (document.getElementById('progress') ? 430 : 300) - 900 }) as DOMRect,
    )
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    fireEvent.scroll(window)
    act(() => writeStored(STORAGE_KEY, { watched: [panda.lessons[0].id], last: panda.lessons[0].id }, 'cloud'))
    expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 130, behavior: 'instant' })
  })

  it('does not scroll for them while you are at the top of the page', () => {
    renderWith()
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ top: document.getElementById('progress') ? 430 : 300 }) as DOMRect,
    )
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    fireEvent.scroll(window)
    act(() => writeStored(STORAGE_KEY, { watched: [panda.lessons[0].id], last: panda.lessons[0].id }, 'cloud'))
    expect(scrollBy).not.toHaveBeenCalled()
  })

  it("links to RealLife's video, and to the app only when RealLife gives a link", () => {
    renderWith()
    fireEvent.click(header('Kung Fu Panda'))
    const rows = within(screen.getByRole('list', { name: 'Kung Fu Panda lessons' })).getAllByRole('listitem')
    const [first] = panda.lessons
    const video = within(rows[0]).getByRole('link', { name: /^YouTube/ })
    expect(video).toHaveAttribute('href', `https://www.youtube.com/watch?v=${first.id}`)
    expect(video).toHaveAttribute('target', '_blank')
    expect(video).toHaveAttribute('rel', 'noreferrer')
    expect(within(rows[0]).getByRole('link', { name: /^RealLife app/ })).toHaveAttribute('href', first.app)
    const noApp = panda.lessons.findIndex((l) => !l.app)
    expect(within(rows[noApp]).queryByRole('link', { name: /^RealLife app/ })).toBeNull()
  })

  it('Next up: watch it, tick it, and find it in the list', () => {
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

    type('simpsons') // hides it from the list
    fireEvent.click(within(nextUp()).getByRole('button', { name: 'Show in list' }))
    expect(header('Kung Fu Panda')).toHaveAttribute('aria-expanded', 'true')
    expect(document.activeElement).toBe(document.getElementById(`lesson-${third.id}`))
    expect(names()).toHaveLength(217)
  })

  it('says when a movie is finished', () => {
    renderWith(ids('Luca'))
    expect(within(nextUp()).getByRole('heading', { name: 'Pick a movie or series' })).toBeInTheDocument()
    expect(nextUp()).toHaveTextContent('You finished Luca. Pick what to watch next below.')
  })

  it('says when everything is watched', () => {
    renderWith(englishList.groups.flatMap((g) => g.lessons.map((l) => l.id)))
    expect(within(nextUp()).getByRole('heading', { name: 'All done' })).toBeInTheDocument()
  })

  it('searches, filters, and is honest about what is not there', () => {
    renderWith()
    type('iron man')
    expect(names()).toEqual(['Iron Man'])
    expect(screen.queryByRole('heading', { level: 2, name: 'One lesson' })).toBeNull()

    filter('Series')
    expect(screen.getByText('Nothing in Series for “iron man”. In the whole list:')).toBeInTheDocument()
    expect(names()).toEqual(['Iron Man'])

    filter('All')
    type('captain marvel')
    expect(
      screen.getByText('No “captain marvel” lesson found on RealLife’s YouTube channel. These are close:'),
    ).toBeInTheDocument()
    expect(names()).toHaveLength(12)

    type('')
    filter('Marvel')
    expect(screen.getByRole('button', { name: 'Marvel' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('12 movies and series, 23 lessons.')).toBeInTheDocument()
  })
})

describe('saving, loading and clearing', () => {
  const load = (data: unknown, name = 'ticks.json') =>
    fireEvent.change(screen.getByTestId('load-file'), { target: { files: [new File([JSON.stringify(data)], name)] } })

  it('loads a ticks file, after asking when there are ticks already', async () => {
    renderWith([panda.lessons[0].id])
    const [a, b] = ids('Luca')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    load({ page: 'English Log', saved: '2026-12-23', watched: [a, b], last: b })
    await screen.findByText('Nothing changed.')
    expect(stored().watched).toEqual([panda.lessons[0].id])
    load({ page: 'English Log', saved: '2026-12-23', watched: [a, b], last: b })
    await screen.findByText('Loaded 2 ticks from "ticks.json", saved on 23 December 2026.')
    expect(confirm).toHaveBeenLastCalledWith('Replace your 1 tick with the 2 in this file?')
    expect(stored()).toEqual({ watched: [a, b], last: b })
    expect(within(nextUp()).getByRole('heading', { name: 'Luca' })).toBeInTheDocument()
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
