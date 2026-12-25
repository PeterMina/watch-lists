// Draws the My Courses page with made-up lessons: what I see, what everyone else sees, and what a click saves.

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import HomePage from '../../../home/HomePage'
import { writeStored } from '../../../shared/storage'
import type { Cloud } from '../../../sync/cloud'
import { createSyncEngine, type SyncEngine, type SyncView } from '../../../sync/engine'
import { SyncProvider } from '../../../sync/SyncProvider'
import MyCourses from '../MyCourses'
import { STORAGE_KEY } from '../state'
import { sample, stored } from './sample'

const me = { uid: 'peter', name: 'Peter Mina' }
const RECORD = 'watch-lists-sync-v1'

const engineWith = (view: Partial<SyncView>): SyncEngine => {
  const v: SyncView = { status: 'off', user: null, message: '', ...view }
  return {
    view: () => v,
    subscribe: () => () => {},
    start: async () => {},
    preload: () => {},
    signIn: async () => {},
    signOut: async () => {},
    clearReaches: () => null,
    account: () => null,
    stop: () => {},
  }
}
const draw = (engine: SyncEngine | null = null, page: ReactNode = <MyCourses />) =>
  render(
    <SyncProvider engine={engine}>
      <MemoryRouter>{page}</MemoryRouter>
    </SyncProvider>,
  )
const keep = (s: object = {}) => localStorage.setItem(STORAGE_KEY, JSON.stringify(stored(s)))
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
const click = (name: string | RegExp, where: Pick<typeof screen, 'getByRole'> = screen) =>
  fireEvent.click(where.getByRole('button', { name }))
const stage = () => within(screen.getByRole('region', { name: 'STAGE Academy' }))
const film = () => within(screen.getByRole('region', { name: 'Content creation masterclass' }))
const list = () => within(screen.getByRole('region', { name: 'All lessons' }))
const videos = () => within(screen.getByRole('region', { name: 'My first 100 videos' }))

/** Every lesson, part and link of the made-up courses: nothing of this may reach a visitor. */
const secrets = [sample.stage, sample.film].flatMap((c) => [
  c.url,
  ...c.parts.flatMap((p) => [p.title, ...p.lessons.map((l) => l.title)]),
])

const pages: [string, ReactNode][] = [
  ['My Courses', <MyCourses />],
  ['the home page', <HomePage />],
]

describe.each(pages)('who sees the lessons on %s', (_name, page) => {
  beforeEach(() => keep({ watched: ['hi'], posted: ['2026-12-24T12:00:00.000Z'] }))

  /** The page as it is with nothing stored at all: anything that differs would tell a visitor something. */
  const nothingStored = (view: Partial<SyncView>) => {
    const mine = localStorage.getItem(STORAGE_KEY)!
    localStorage.removeItem(STORAGE_KEY)
    const { container, unmount } = draw(engineWith(view), page)
    const html = container.innerHTML
    unmount()
    localStorage.setItem(STORAGE_KEY, mine)
    return html
  }
  /** React gives every drawing an id with a running number, so two drawings of one page differ in them. */
  const withoutIds = (html: string) => html.replace(/_r_[0-9a-z]+_/g, 'id')
  const expectHidden = (html: string, view: Partial<SyncView> = {}) => {
    for (const s of secrets) expect(html).not.toContain(s)
    expect(withoutIds(html)).toBe(withoutIds(nothingStored(view)))
  }

  it.each<[string, Partial<SyncView>]>([
    ['signed out', {}],
    ['signing in', { status: 'starting' }],
    ['somebody else', { status: 'not-owner' }],
    ['an account that is not set up', { status: 'setup', user: me }],
  ])('%s: nobody', (_who, view) => {
    const { container } = draw(engineWith(view), page)
    expect(container.innerHTML).toContain('STAGE Academy')
    expectHidden(container.innerHTML, view)
  })

  it.each<SyncView['status']>(['starting', 'saving', 'saved', 'offline', 'error'])('me, while it says %s', (status) => {
    const { container } = draw(engineWith({ status, user: me }), page)
    expect(container.innerHTML).toContain('1.1 Stand')
  })

  it('Sign out hides them at once, also while still connecting', () => {
    localStorage.setItem(RECORD, JSON.stringify(me))
    const engine = createSyncEngine({ loadCloud: () => new Promise<Cloud>(() => {}), ownerUid: me.uid })
    const { container } = draw(engine, page)
    expect(container.innerHTML).toContain('1.1 Stand')
    act(() => void engine.signOut())
    expectHidden(container.innerHTML)
    engine.stop()
  })

  it('signing out in another tab hides them at once', () => {
    localStorage.setItem(RECORD, JSON.stringify(me))
    const engine = createSyncEngine({ loadCloud: () => new Promise<Cloud>(() => {}), ownerUid: me.uid })
    const { container } = draw(engine, page)
    expect(engine.view().status).toBe('starting')
    expect(container.innerHTML).toContain('1.1 Stand')
    act(() => {
      localStorage.removeItem(RECORD)
      window.dispatchEvent(new StorageEvent('storage', { key: RECORD, newValue: null }))
    })
    expectHidden(container.innerHTML)
    engine.stop()
  })
})

describe('a visitor', () => {
  it('sees the two courses and their teachers, and nothing to save or load', () => {
    draw(engineWith({}))
    expect(screen.getByText("Two courses I'm working through.")).toBeInTheDocument()
    expect(stage().getByText('Vinh Giang. Speaking and communication.')).toBeInTheDocument()
    expect(film().getByRole('heading')).toHaveTextContent('ماستركلاس صناعة المحتوى')
    expect(screen.getAllByText("My lessons and progress only show when I'm signed in.")).toHaveLength(2)
    expect(screen.queryAllByRole('button')).toEqual([])
    expect(screen.queryByRole('region', { name: 'My first 100 videos' })).toBeNull()
  })
})

describe('the next lesson', () => {
  it('stands in the light, with a link to that lesson', () => {
    keep({ watched: ['hi'], tried: ['1.1', '1.2'] })
    draw()
    expect(stage().getByText('1.1 Stand')).toBeInTheDocument()
    expect(stage().getByText('Part 1')).toBeInTheDocument()
    expect(stage().getByRole('link', { name: 'Open this lesson' })).toHaveAttribute(
      'href',
      'https://example.com/stage/1.1',
    )
    expect(stage().getByText('1 of 8 lessons done')).toBeInTheDocument()
    expect(stage().getByText('2 tried')).toBeInTheDocument()
    expect(stage().getByRole('img', { name: '1 of 4 lamps lit, one for each part of the course' })).toBeInTheDocument()
  })

  it('opens the course when the lesson has no page of its own', () => {
    keep({ watched: ['f1-1'] })
    draw()
    expect(film().getByText('أول 100 فيديو').closest('[lang]')).toHaveAttribute('dir', 'rtl')
    expect(film().getByRole('link', { name: 'Open the course' })).toHaveAttribute('href', 'https://example.com/film')
    expect(film().getByText('Chapter 1 of 2')).toBeInTheDocument()
    expect(film().getByText('1 of 3 lessons done')).toBeInTheDocument()
  })

  it('says so when a course is finished', () => {
    keep({ watched: ['f1-1', 'f1-2', 'f2-1'] })
    draw()
    expect(film().getByText('خلصت الكورس')).toBeInTheDocument()
    expect(film().getByText('Chapter 2 of 2')).toBeInTheDocument()
  })
})

describe('the list of lessons', () => {
  it('opens the part I am in, and a tick moves the next lesson on and is saved', () => {
    keep({ watched: ['hi'] })
    draw()
    const tick = list().getByRole('button', { name: 'Done: 1.1 Stand' })
    expect(tick).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(tick)
    expect(tick).toHaveAttribute('aria-pressed', 'true')
    expect(stage().getByText('1.1.1 Stand, example')).toBeInTheDocument()
    expect(saved()).toMatchObject({ watched: ['hi', '1.1'] })
    fireEvent.click(tick)
    expect(saved().watched).toEqual(['hi'])
  })

  it('keeps a part open when its last lesson is ticked, and opens the next one', () => {
    keep({ watched: ['hi', '1.1', '1.2'] })
    draw()
    const part = (title: string) => list().getByText(title).closest('details')!
    expect(part('Part 1').open).toBe(true)
    expect(part('Part 2').open).toBe(false)
    click('Done: 1.2.1 Breathe, question', list())
    expect(part('Part 1').open).toBe(true)
    expect(part('Part 2').open).toBe(true)
  })

  it('opens only the part I am in when my newer ticks arrive from the account', async () => {
    keep()
    draw()
    const open = () => [...document.querySelectorAll<HTMLDetailsElement>('.lesson-part')].map((d) => d.open)
    expect(open()).toEqual([true, false, false, false])
    await act(() => new Promise((r) => setTimeout(r, 20))) // the browser tells about the part the page opened
    act(() => writeStored(STORAGE_KEY, stored({ watched: ['hi', '1.1', '1.2', '1.2.1'] }), 'cloud'))
    expect(open()).toEqual([false, false, false, true])
  })

  it('remembers which parts I opened and closed myself', () => {
    keep({ watched: ['hi'] })
    draw()
    const part = (title: string) => list().getByText(title).closest('details')!
    fireEvent.click(list().getByText('Part 2'))
    fireEvent.click(list().getByText('Part 1'))
    expect([part('Part 1').open, part('Part 2').open]).toEqual([false, true])
    act(() => writeStored(STORAGE_KEY, stored({ watched: ['hi', '1.1'] }), 'cloud'))
    expect([part('Part 1').open, part('Part 2').open]).toEqual([false, true])
  })

  it('keeps what I click under my finger when the page above it grows', () => {
    keep({ watched: ['hi'] })
    draw()
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    const tick = list().getByRole('button', { name: 'Done: 1.1 Stand' })
    const top = vi.spyOn(tick, 'getBoundingClientRect')
    top.mockReturnValueOnce({ top: 100 } as DOMRect).mockReturnValue({ top: 140 } as DOMRect)
    fireEvent.click(tick)
    expect(scrollBy).toHaveBeenCalledWith({ top: 40, behavior: 'instant' })
    vi.restoreAllMocks()
  })

  it('writes English in the Arabic list from left to right', () => {
    const lessons = [
      { id: 'a', title: 'واحد' },
      { id: 'b', title: 'سؤال', kind: 'qa' },
      { id: 'c', title: 'ملف', file: true },
    ]
    keep({ lessons: { film: { parts: [{ id: 'f', title: 'فصل', lessons }] } } })
    draw()
    for (const english of ['1 Q&A video', '(a file to download)'])
      expect(list().getByText(english)).toHaveAttribute('dir', 'ltr')
  })

  it('has "Tried it" on the main lessons of STAGE Academy only', () => {
    keep()
    draw()
    const tried = list().getAllByRole('button', { name: /^Tried it/, hidden: true })
    expect(tried).toHaveLength(4)
    click('Tried it: 1.2 Breathe', {
      getByRole: ((r: string, o: object) => list().getByRole(r, { ...o, hidden: true })) as never,
    })
    expect(saved()).toMatchObject({ tried: ['1.2'], watched: [] })
    click('See all lessons', film())
    expect(list().queryAllByRole('button', { name: /^Tried it/, hidden: true })).toEqual([])
  })

  it('folds the extras, and says what is in there', () => {
    keep()
    draw()
    expect(list().getByText('1 support video and 1 Q&A video').closest('details')!.open).toBe(false)
    expect(list().getByText('(a file to download)').parentElement).toHaveTextContent('The book (a file to download)')
  })

  it('shows one course at a time, the Arabic one from right to left', () => {
    keep()
    draw()
    expect(list().queryByText('درس للتجربة')).toBeNull()
    click('See all lessons', film())
    expect(list().getByText('درس للتجربة').closest('[dir]')).toHaveAttribute('dir', 'rtl')
    expect(list().queryByText('1.1 Stand')).toBeNull()
    expect(list().getByRole('heading', { level: 2 })).toHaveFocus()
  })

  it('"See all lessons" brings the list up with the names of the courses in view', () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = function () {
      scroll(this)
    }
    keep()
    draw()
    click('See all lessons', film())
    expect(scroll).toHaveBeenCalledTimes(1)
    expect(scroll.mock.calls[0][0]).toContainElement(screen.getByRole('group', { name: 'Lessons of' }))
    delete (Element.prototype as Partial<Element>).scrollIntoView
  })
})

it('a piece of the bar for each part, filled as far as I am in it', () => {
  keep({ watched: ['hi', '1.1', '1.2', 'f1-1'] })
  draw()
  const bar = (room: string) => [...document.querySelectorAll<HTMLElement>(`${room} .bar s`)].map((s) => s.style.width)
  expect(bar('.stage')).toEqual(['100%', '0%', '40%', '0%'])
  expect(bar('.film')).toEqual(['50%', '0%'])
})

describe('which lessons are below', () => {
  it('a button for each course, and the one I see is pressed', () => {
    keep()
    draw()
    const pick = within(screen.getByRole('group', { name: 'Lessons of' }))
    const pressed = () => pick.getAllByRole('button').map((b) => b.getAttribute('aria-pressed'))
    expect(pressed()).toEqual(['true', 'false'])
    expect(pick.getByText('ماستركلاس صناعة المحتوى')).toHaveAttribute('lang', 'ar')
    click('ماستركلاس صناعة المحتوى', pick)
    expect(pressed()).toEqual(['false', 'true'])
    expect(list().getByText('درس للتجربة')).toBeInTheDocument()
    click('STAGE Academy', pick)
    expect(list().getByText('1.1 Stand')).toBeInTheDocument()
  })

  it('nothing to pick when only one course is here', () => {
    keep({ lessons: { film: sample.film } })
    draw()
    expect(screen.queryByRole('group', { name: 'Lessons of' })).toBeNull()
    expect(list().getByText('درس للتجربة')).toBeInTheDocument()
  })

  it('the small picture of a part is lit when the part is done, and half lit when I am in it', () => {
    keep({ watched: ['hi'] })
    draw()
    const pictures = () => [...document.querySelectorAll('.lesson-part .tile')].map((t) => t.classList[1])
    expect(pictures()).toEqual(['on', 'off', 'half', 'off'])
  })

  it('light falls only from the lamps that are on or half on', () => {
    keep({ watched: ['hi'] })
    draw()
    const beams = [...document.querySelectorAll('.beams polygon')].map((b) => b.getAttribute('fill')!.slice(5, -1))
    expect(beams).toEqual([expect.stringMatching(/on$/), expect.stringMatching(/half$/)])
    for (const id of beams) expect(document.getElementById(id)).toBeInTheDocument() // the light it points at is there
  })
})

describe('my first 100 videos', () => {
  /** Video 1 on 1 January, video 2 on 2 January, and so on */
  const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i, 12)).toISOString())
  const frames = () => [...document.querySelectorAll('.strip > *')]
  const numbers = () => frames().map((f) => Number(f.querySelector('b')!.textContent))

  it('counts one up, and takes one back', () => {
    keep()
    draw()
    const count = () => videos().getByRole('status').textContent
    expect(count()).toBe('0 of 100 posted')
    expect(videos().queryByRole('button', { name: 'Take one back' })).toBeNull()
    click('I posted a video', videos())
    click('I posted a video', videos())
    expect(count()).toBe('2 of 100 posted')
    expect(saved().posted).toHaveLength(2)
    click('Take one back', videos())
    click('Take one back', videos())
    expect(count()).toBe('0 of 100 posted')
    expect(videos().getByRole('button', { name: 'I posted a video' })).toHaveFocus()
  })

  it('shows ten frames of film: the day of each posted video, and the next one marked', () => {
    keep({ posted: days(3) })
    draw()
    expect(numbers()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(videos().getAllByRole('listitem')).toHaveLength(10)
    expect(frames().map((f) => f.className)).toEqual(['on', 'on', 'on', 'up', '', '', '', '', '', ''])
    expect(frames()[2]).toHaveTextContent('3 3 Jan')
    expect(frames()[3]).toHaveTextContent(/^4$/)
  })

  it.each([
    [9, 1, 9],
    [10, 1, 10],
    [11, 11, 1],
    [14, 11, 4],
    [99, 91, 9],
    [100, 91, 10],
  ])('after %i videos the film starts at %i, with %i of them on it', (posted, first, on) => {
    keep({ posted: days(posted) })
    draw()
    expect(numbers()).toEqual(Array.from({ length: 10 }, (_, i) => first + i))
    expect(document.querySelectorAll('.strip .on')).toHaveLength(on)
    const button = videos().getByRole('button', { name: 'I posted a video' })
    if (posted === 100) expect(button).toBeDisabled()
    else expect(button).toBeEnabled()
  })
})

describe('before my lessons are here', () => {
  it.each<[SyncView['status'], string]>([
    ['starting', 'Getting my lessons from my account…'],
    ['saving', 'Getting my lessons from my account…'],
    ['offline', "I'm offline. My lessons come back when I'm online."],
    ['saved', 'My lessons aren’t here yet. Load them from a file, at the bottom of this page.'],
  ])('while it says %s', (status, message) => {
    draw(engineWith({ status, user: me }))
    expect(screen.getAllByText(message.replace('’', "'"))).toHaveLength(2)
  })
})

describe('the file and Clear', () => {
  afterEach(() => vi.restoreAllMocks())
  const load = (content: object) =>
    fireEvent.change(screen.getByTestId('load-file'), {
      target: { files: [new File([JSON.stringify(content)], 'lessons.json')] },
    })

  it('brings my lessons in, without asking, and keeps my ticks', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ watched: ['hi'] }))
    draw()
    load({ lessons: sample })
    expect(await screen.findByText('Loaded 11 lessons from "lessons.json". Your ticks are kept.')).toBeInTheDocument()
    expect(confirm).not.toHaveBeenCalled()
    expect(stage().getByText('1.1 Stand')).toBeInTheDocument()
    expect(saved()).toMatchObject({ watched: ['hi'] })
  })

  it('keeps a tick that arrives from the account while the file is being read', async () => {
    keep({ watched: ['hi'] })
    draw()
    let read: (text: string) => void = () => {}
    const slow = { name: 'lessons.json', text: () => new Promise<string>((ok) => (read = ok)) }
    fireEvent.change(screen.getByTestId('load-file'), { target: { files: [slow] } })
    act(() => writeStored(STORAGE_KEY, stored({ watched: ['hi', '1.1'] }), 'cloud'))
    await act(async () => read(JSON.stringify({ lessons: sample })))
    expect(saved().watched).toEqual(['hi', '1.1'])
  })

  it('asks before other ticks take the place of mine', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    keep({ watched: ['hi'] })
    draw()
    load({ watched: ['1.1', '1.2'] })
    await waitFor(() => expect(saved().watched).toEqual(['1.1', '1.2']))
    expect(confirm).toHaveBeenCalledWith('Replace your 1 tick with the 2 in this file?')
    expect(saved().lessons.stage.parts).toHaveLength(4)
  })

  it('Clear takes the ticks away and keeps the lessons', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    keep({ watched: ['hi'], tried: ['1.1'], posted: ['2026-12-24T12:00:00.000Z'] })
    draw()
    click('Clear my ticks')
    expect(confirm).toHaveBeenCalledWith('Clear your ticks and your count of videos? Your lessons stay.')
    expect(saved()).toMatchObject({ watched: [], tried: [], posted: [] })
    expect(stage().getByText('Welcome')).toBeInTheDocument()
  })

  it('Clear says when it reaches the account too', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    keep({ watched: ['hi'] })
    localStorage.setItem(RECORD, JSON.stringify(me))
    const engine = createSyncEngine({ loadCloud: () => new Promise<Cloud>(() => {}), ownerUid: me.uid })
    draw(engine)
    click('Clear my ticks')
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('This also clears them in your account.'))
    engine.stop()
  })
})

it('lessons that arrive from the account show at once', () => {
  draw(engineWith({ status: 'saving', user: me }))
  act(() => writeStored(STORAGE_KEY, stored({ watched: ['hi'] }), 'cloud'))
  expect(stage().getByText('1.1 Stand')).toBeInTheDocument()
})

describe('the lights and the screens', () => {
  const people = () => document.querySelectorAll('.crowd > g').length
  const lights = () => document.querySelectorAll('.crowd .held').length
  const screens = () => [...document.querySelectorAll('.screens li')].map((li) => li.className)

  it('one light in the crowd and one screen on the wall for each lesson done', () => {
    keep({ watched: ['hi', '1.1', 'f1-1'] })
    draw()
    expect([people(), lights()]).toEqual([8, 2])
    expect(screens()).toEqual(['on', 'rec', ''])
  })

  it('a visitor sees the same dark rooms, however many lessons there are', () => {
    keep({ watched: ['hi', '1.1', 'f1-1'] })
    draw(engineWith({}))
    expect([people(), lights()]).toEqual([60, 0])
    expect(screens()).toEqual(Array(36).fill(''))
  })
})
