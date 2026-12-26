// The home page for me: my day at the top, and my lists in groups.

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sampleSessions } from '../lists/kholysthenics/__tests__/sample'
import { fakeStore } from '../projects/__tests__/fakeStore'
import { allPictures, dataOf, shed, site } from '../projects/__tests__/sample'
import { writeStored } from '../shared/storage'
import type { Cloud } from '../sync/cloud'
import type { SyncEngine, SyncView } from '../sync/engine'
import { SyncProvider } from '../sync/SyncProvider'
import HomePage from './HomePage'

// 25 December 2026 is 16 Kiahk
vi.hoisted(() => vi.setSystemTime(new Date('2026-12-25T12:00:00')))

const peter = { uid: 'me', name: 'Peter Mina' }
const stories = () => fakeStore({ site: dataOf(site), shed: dataOf(shed) }, allPictures)

function home(fake: ReturnType<typeof fakeStore> | null = stories(), start: Partial<SyncView> = {}) {
  let view: SyncView = { status: 'saved', user: peter, message: '', ...start }
  let account = fake && { cloud: { stories: fake.store } as Cloud, uid: 'me' }
  const listeners = new Set<() => void>()
  const engine: SyncEngine = {
    view: () => view,
    subscribe: (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    start: async () => {},
    preload: () => {},
    signIn: async () => {},
    signOut: async () => {},
    clearReaches: () => null,
    account: () => account,
    stop: () => {},
  }
  render(
    <SyncProvider engine={engine}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </SyncProvider>,
  )
  return () =>
    act(() => {
      view = { status: 'off', user: null, message: '' }
      account = null
      listeners.forEach((fn) => fn())
    })
}

const keep = (key: string, value: object) => localStorage.setItem(key, JSON.stringify(value))
const marks = (...days: string[]) => keep('streak-v1', { days })
const group = (name: string) => within(screen.getByRole('region', { name }))
const openPoster = (name: string) => screen.getByRole('navigation', { name }).querySelector<HTMLElement>('.world.on')!
const lede = () => document.querySelector('.lede')!

beforeEach(() => {
  let n = 0
  URL.createObjectURL = vi.fn(() => `blob:picture-${++n}`)
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => {
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
})

describe('who gets the dashboard', () => {
  it('me: the day, and five groups', () => {
    home()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Friday 25 December')
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Faith',
      'Training',
      'Learning',
      'Watching',
      'Making',
    ])
    expect(screen.queryByRole('navigation', { name: 'Go to a list' })).toBeNull()
  })

  it('also while my browser is still connecting', () => {
    home(null, { status: 'starting' })
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Friday 25 December')
  })

  it('a visitor, or a sign-in that is not mine, gets the page with every card', () => {
    for (const start of [{ status: 'off', user: null }, { status: 'not-owner' }] as const) {
      document.body.innerHTML = ''
      home(null, start)
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("What I'm watching and learning")
      expect(screen.getByRole('navigation', { name: 'Go to a list' })).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: 'Making' })).toBeNull()
      expect(document.querySelectorAll('.show')).toHaveLength(10)
    }
  })

  it('signing out takes it away at once', async () => {
    keep('kholysthenics-log-v1', { sessions: sampleSessions() })
    keep('my-courses-v1', {
      lessons: { stage: { parts: [{ id: 'p', title: 'Part', lessons: [{ id: 'l', title: 'A secret lesson' }] }] } },
      watched: [],
    })
    marks('2026-12-24 my a')
    const signOut = home()
    await screen.findByText('The garden shed')
    expect(openPoster('Learning')).toHaveTextContent('A secret lesson')
    expect(openPoster('Training')).toHaveTextContent('Day 10')
    signOut()
    expect(document.body.textContent).not.toMatch(/A secret lesson|Day 10/)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("What I'm watching and learning")
    expect(document.body.textContent).not.toMatch(/garden shed|made-up|الكتاب المقدس/)
  })
})

describe('the top: my day', () => {
  it('says what I did today, and which groups are still open', () => {
    marks('2026-12-24 one a', '2026-12-25 conan b', '2026-12-25 nah c', '2026-12-25 conan d')
    home()
    expect(lede()).toHaveTextContent('Done today: النهاردة and Conan Pace. Still open: training and learning.')
    expect(within(lede() as HTMLElement).getByText('النهاردة')).toHaveAttribute('lang', 'ar')
  })

  it('nothing yet: what one tick makes it', () => {
    marks('2026-12-23 conan a', '2026-12-24 conan b')
    home()
    expect(lede()).toHaveTextContent(/^Nothing ticked yet today\. Tick one thing and it's 3 days in a row\.$/)
  })

  it('a tick on a list this page does not know yet counts as today', () => {
    marks('2026-12-24 conan a', '2026-12-25 zzz b')
    home()
    expect(lede()).toHaveTextContent(/^Done today on another list\.$/)
  })

  it('nothing yet, and no streak to go on with', () => {
    home()
    expect(lede()).toHaveTextContent(/^Nothing ticked yet today\.$/)
  })

  it('something in every group', () => {
    keep('kholysthenics-log-v1', {
      sessions: sampleSessions().map((s) => (s.loggedAt === '2026-12-23' ? { ...s, loggedAt: '2026-12-25' } : s)),
    })
    marks('2026-12-25 conan b', '2026-12-25 nah c', '2026-12-25 eng d')
    home()
    expect(lede()).toHaveTextContent(
      'Done today: النهاردة, Kholysthenics, English Log and Conan Pace. Something in every group.',
    )
  })

  it('follows a tick from my phone', () => {
    home()
    act(() => writeStored('streak-v1', { days: ['2026-12-25 marvel a'] }, 'cloud'))
    expect(lede()).toHaveTextContent('Done today: Marvel Pace.')
  })
})

describe('a group', () => {
  it('has the last seven days', () => {
    marks('2026-12-23 one a', '2026-12-24 one a', '2026-12-25 conan b')
    home()
    expect(group('Watching').getByText('3 of the last 7 days')).toBeInTheDocument()
    expect(group('Learning').getByText('0 of the last 7 days')).toBeInTheDocument()
    const strip = (name: string) =>
      [...screen.getByRole('region', { name }).querySelectorAll('.week polygon')].map((p) => p.getAttribute('class'))
    expect(strip('Watching')).toEqual(['early', 'early', 'early', 'early', 'yes', 'yes', 'yes'])
    expect(strip('Learning')).toEqual(['early', 'early', 'early', 'early', 'no', 'no', 'open'])
  })

  it('has its lists as posters, and the one I used last is open, with what is next', () => {
    marks('2026-12-24 one a', '2026-12-25 marvel b')
    keep('marvel-pace-v1', { watched: ['iron-man'] })
    home()
    const names = within(screen.getByRole('navigation', { name: 'Watching' })).getAllByRole('link')
    expect(names.map((a) => a.getAttribute('href'))).toEqual(['/conan-pace', '/one-pace-log', '/marvel-pace'])
    expect(openPoster('Watching')).toHaveTextContent('Marvel PaceThe Incredible Hulk (2008)✓ Watched today')
    expect(openPoster('Learning')).toHaveTextContent(/^English Log.*Nothing ticked yet$/)
  })

  it('says how far I am when it was not today', () => {
    marks('2026-12-24 marvel b')
    keep('marvel-pace-v1', { watched: ['iron-man'] })
    home()
    expect(openPoster('Watching')).toHaveTextContent('1 of 55 watched')
  })

  it("النهاردة says today's episode, and if I watched that one", () => {
    marks('2026-12-25 nah a')
    home()
    // I ticked another day today: today's own episode still waits
    expect(openPoster('Faith')).toHaveTextContent(/Today, \d+ minutes$/)
    act(() => writeStored('elnaharda-v1', { watched: ['4-16'] }, 'cloud'))
    expect(openPoster('Faith')).toHaveTextContent(/✓ Watched today, \d+ minutes$/)
  })

  it("النهاردة: today's episode, ticked a day early", () => {
    keep('elnaharda-v1', { watched: ['4-16'] })
    marks('2026-12-24 nah a')
    home()
    expect(openPoster('Faith')).toHaveTextContent(/✓ Watched, \d+ minutes$/)
  })

  it('opens into the cards I have now, and closes again', () => {
    home()
    expect(screen.queryByRole('article')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Learning' }))
    expect(group('Learning').getAllByRole('article')).toHaveLength(5)
    expect(group('Learning').getByRole('link', { name: 'Open English Log' })).toHaveAttribute('href', '/english-log')
    expect(screen.getAllByRole('article')).toHaveLength(5)
    fireEvent.click(screen.getByRole('button', { name: 'Close Learning' }))
    expect(screen.queryByRole('article')).toBeNull()
  })

  it('has no id twice on the page, also with every group open', () => {
    home()
    const once = () => {
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
      expect(ids).toEqual([...new Set(ids)])
    }
    once()
    for (const name of ['Faith', 'Training', 'Learning', 'Watching'])
      fireEvent.click(screen.getByRole('button', { name }))
    expect(screen.getAllByRole('article')).toHaveLength(11)
    once()
  })
})

describe('Making: my projects', () => {
  const making = () => within(screen.getByRole('navigation', { name: 'Making' }))

  it('has them all, the latest episode first, and each opens its last episode', async () => {
    home()
    const mine = await making().findByRole('link', { name: /^The garden shed/ })
    expect(mine).toHaveAttribute('href', '/projects/shed/2')
    expect(mine).toHaveTextContent('A roof that leaks')
    expect(group('Making').getByText('9 projects, 85 episodes')).toBeInTheDocument()
    expect([...document.querySelectorAll('.g-making .week polygon')].map((p) => p.getAttribute('class'))).toEqual([
      'no',
      'no',
      'yes',
      'no',
      'yes',
      'no',
      'open',
    ])
    expect(making().getAllByRole('link')).toHaveLength(9)
    expect(screen.getByRole('link', { name: 'Making' })).toHaveAttribute('href', '/projects')
    await waitFor(() => expect(mine.innerHTML).toContain('blob:'))
  })

  it('while my stories are coming, the open ones are there already', () => {
    home(null, { status: 'starting' })
    expect(making().getAllByRole('link')).toHaveLength(8)
    expect(group('Making').getByText('Getting my stories from my account…')).toBeInTheDocument()
  })

  it('no internet: it says so, and everything else is there', async () => {
    const fake = stories()
    fake.state.offline = true
    home(fake)
    expect(await screen.findByText("I'm offline. My stories come back when I'm online.")).toBeInTheDocument()
    expect(making().getAllByRole('link')).toHaveLength(8)
    expect(openPoster('Watching')).toHaveTextContent('Conan Pace')
  })
})
