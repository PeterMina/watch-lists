// Draws the Kholysthenics page with made-up workouts: what I see, and what everyone else sees.

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../App'
import HomePage from '../../../home/HomePage'
import { readStored, writeStored } from '../../../shared/storage'
import type { Cloud } from '../../../sync/cloud'
import { createSyncEngine, type SyncEngine, type SyncView } from '../../../sync/engine'
import { SyncProvider } from '../../../sync/SyncProvider'
import { FollowApp } from '../FollowApp'
import Kholysthenics from '../Kholysthenics'
import { fromApp } from '../model'
import { STORAGE_KEY } from '../state'
import { appSessions, day10Done, keepInApp, SYNCED_AT } from './sample'

// The whole site is drawn without sign-in, also on a computer that has its settings.
vi.mock('../../../sync/config', () => ({ syncConfig: null }))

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
    stop: () => {},
  }
}
const draw = (engine: SyncEngine | null = null, page: ReactNode = <Kholysthenics />) =>
  render(
    <SyncProvider engine={engine}>
      <MemoryRouter>{page}</MemoryRouter>
    </SyncProvider>,
  )
const log = (app: unknown[] = appSessions(), at = SYNCED_AT) => ({ at, sessions: fromApp(app) })
const keep = (value: object = log()) => localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
const region = (name: string | RegExp) => within(screen.getByRole('region', { name }))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-24T12:00:00'))
})
afterEach(() => vi.useRealTimers())

const pages: [string, ReactNode][] = [
  ['the page', <Kholysthenics />],
  ['the home page', <HomePage />],
]

describe.each(pages)('who sees my numbers on %s', (_name, page) => {
  beforeEach(() => keep())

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
  const withoutIds = (html: string) => html.replace(/_r_[0-9a-z]+_/g, 'id')
  const expectHidden = (html: string, view: Partial<SyncView> = {}) => {
    expect(html).not.toMatch(/Weighted|weighted pull|Day \d|Sample|\+17\.5|17\.5 kg|since October/)
    expect(withoutIds(html)).toBe(withoutIds(nothingStored(view)))
  }

  it.each<[string, Partial<SyncView>]>([
    ['signed out', {}],
    ['signing in', { status: 'starting' }],
    ['somebody else', { status: 'not-owner' }],
    ['an account that is not set up', { status: 'setup', user: me }],
  ])('%s: nobody', (_who, view) => {
    const { container } = draw(engineWith(view), page)
    expect(container.innerHTML).toContain('My weighted calisthenics log')
    expectHidden(container.innerHTML, view)
  })

  it.each<SyncView['status']>(['starting', 'saving', 'saved', 'offline', 'error'])('me, while it says %s', (status) => {
    const { container } = draw(engineWith({ status, user: me }), page)
    expect(container.innerHTML).toMatch(/Day 10/)
  })

  it('signing out hides them at once, here and in another tab', () => {
    localStorage.setItem(RECORD, JSON.stringify(me))
    const connecting = () => createSyncEngine({ loadCloud: () => new Promise<Cloud>(() => {}), ownerUid: me.uid })
    const here = connecting()
    const first = draw(here, page)
    expect(first.container.innerHTML).toMatch(/Day 10/)
    act(() => void here.signOut())
    expectHidden(first.container.innerHTML)
    here.stop()
    first.unmount()

    localStorage.setItem(RECORD, JSON.stringify(me))
    const other = connecting()
    const { container } = draw(other, page)
    expect(container.innerHTML).toMatch(/Day 10/)
    act(() => {
      localStorage.removeItem(RECORD)
      window.dispatchEvent(new StorageEvent('storage', { key: RECORD, newValue: null }))
    })
    expectHidden(container.innerHTML)
    other.stop()
  })
})

describe('taking the workouts from the app', () => {
  it.each<[string, Partial<SyncView>, boolean]>([
    ['me', { status: 'saved', user: me }, true],
    ['signed out', {}, false],
    ['somebody else', { status: 'not-owner' }, false],
  ])('%s', (_who, view, takes) => {
    keepInApp()
    draw(engineWith(view), <FollowApp />)
    expect(readStored(STORAGE_KEY) !== null).toBe(takes)
  })

  it.each([
    ['/watch-lists/kholysthenics', /^Day 10$/],
    ['/watch-lists/', /Day 10, Pull: weighted pull ups at \+17\.5 kg/],
  ])('they are there the first time I open %s', (path, text) => {
    vi.stubEnv('BASE_URL', '/watch-lists/')
    window.history.replaceState(null, '', path)
    keepInApp()
    render(<App />)
    expect(screen.getAllByText(text).length).toBeGreaterThan(0)
    window.history.replaceState(null, '', '/')
    vi.unstubAllEnvs()
  })
})

describe('a visitor', () => {
  it('sees what it is, how it works, and the code', () => {
    draw(engineWith({}))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Kholysthenics')
    expect(screen.getByText(/My numbers are private\./)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: "See the app's code" })).toHaveAttribute(
      'href',
      'https://github.com/PeterMina/kholysthenics-app',
    )
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Every session is a mark',
      'Three full sets earn more weight',
      'Miss a day, owe nothing',
    ])
    expect(screen.queryByRole('link', { name: 'Log it in the app' })).toBeNull()
  })
})

describe('me, with no workouts here yet', () => {
  it.each<[string, Partial<SyncView>, RegExp]>([
    ['not opened yet', { status: 'saved', user: me }, /Open this site once on the phone where I use the app/],
    ['still asking', { status: 'starting', user: me }, /Getting my workouts from my account/],
    ['offline', { status: 'offline', user: me }, /I'm offline/],
  ])('%s', (_name, view, text) => {
    draw(engineWith(view))
    expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open the app' })).toHaveAttribute(
      'href',
      'https://petermina.github.io/kholysthenics-app/',
    )
  })
})

describe('the next session', () => {
  it('says what to do, and where to log it', () => {
    keep()
    draw()
    const next = region('Next session')
    expect(next.getByRole('heading')).toHaveTextContent('Day 10 Pull')
    expect(next.getByText('Next session. Last one: 23 December.')).toBeInTheDocument()
    const said = next.getAllByRole('term').map((t) => [t.textContent, t.nextElementSibling!.textContent])
    expect(said).toEqual([
      ['Skill first', 'Sample hold, tuck, 4 × 9 sec'],
      ['Top set', 'Weighted pull ups, 3 sets of 4 to 6 at +17.5 kg'],
      ['Volume', 'Sample rows 11×2 setsSample push ups 13×2 sets'],
      ['Accessories', 'Sample band pulls'],
    ])
    expect(next.getByRole('link', { name: 'Log it in the app' })).toHaveAttribute(
      'href',
      'https://petermina.github.io/kholysthenics-app/',
    )
    expect(screen.getByRole('img', { name: '17.5 kg of plates on a chain' })).toBeInTheDocument()
  })

  it('a block that is finished says so', () => {
    keep(log(appSessions().map((s) => (s.block === '7-12' ? { ...s, status: 'done', loggedAt: '2026-12-23' } : s))))
    draw()
    const next = region('Next session')
    expect(next.getByRole('heading')).toHaveTextContent('Block done')
    expect(next.getByRole('link', { name: 'Open the app' })).toBeInTheDocument()
  })

  it('follows the app and my account while the page is open', () => {
    keep()
    draw()
    const logged = appSessions().map((s) => (s.day === 10 ? day10Done() : s))
    act(() => writeStored(STORAGE_KEY, log(logged), 'cloud'))
    expect(region('Next session').getByRole('heading')).toHaveTextContent('Day 11 Supersets')
    act(() => writeStored(STORAGE_KEY, log()))
    expect(region('Next session').getByRole('heading')).toHaveTextContent('Day 10 Pull')
  })
})

describe('all my sessions', () => {
  it('a chalk mark for each one, by month', () => {
    keep()
    draw()
    const marks = region('8 sessions since October')
    expect(marks.getAllByRole('listitem').map((m) => m.textContent)).toEqual(['October 2', 'November 4', 'December 2'])
    const strokes = [...document.querySelectorAll('.marks .tally')].map((t) => t.querySelectorAll('path').length)
    expect(strokes).toEqual([2, 4, 2])
  })

  it('the block, session by session', () => {
    keep()
    draw()
    const block = region('Days 7 to 12')
    expect(block.getByText('This block has 6 sessions. 2 are done, 1 was skipped and 3 are left.')).toBeInTheDocument()
    const rows = block.getAllByRole('listitem')
    expect(rows.map((r) => r.textContent)).toEqual([
      '7PullWeighted pull ups 6/5/4 at +12.5 kg20 December',
      '8LegsSkipped',
      '9PushWeighted dips 6/6/6 at +17.5 kg23 December',
      '10PullWeighted pull ups at +17.5 kgNext',
      '11SupersetsSample hold, tuck',
      '12LegsPistol squat',
    ])
    expect(rows[3]).toHaveClass('now')
    expect(rows[3]).toHaveAttribute('aria-current', 'true')
  })

  it('my best lifts', () => {
    keep()
    draw()
    const best = region('My best lifts')
    expect(best.getAllByRole('figure').map((f) => f.textContent!.replace(/^.*(?=\+)/, ''))).toEqual([
      '+32.5 kgPull-ups',
      '+27.5 kgDips',
      '+7.5 kgMuscle-ups',
    ])
  })
})

describe('the journal', () => {
  const months = () =>
    [...screen.getByRole('region', { name: 'The journal' }).querySelectorAll<HTMLDetailsElement>('.month')].map((m) => [
      m.querySelector('summary')!.textContent,
      m.open,
    ])

  it('has the days before this block, by month, the newest one open', () => {
    keep()
    draw()
    const journal = region('The journal')
    expect(journal.getByText('Days 1 to 6, the way I wrote them. Open a month, then a day.')).toBeInTheDocument()
    expect(months()).toEqual([
      ['November4 sessions', true],
      ['October2 sessions', false],
    ])
    expect(journal.getByText('Day 4').closest('details')).toHaveTextContent('Sample circuit, 1 MU +7.5kg')
  })

  it('shows one kind of session, and says how many there are', async () => {
    keep()
    draw()
    const journal = region('The journal')
    const buttons = () => journal.getAllByRole('button').map((b) => b.textContent)
    expect(buttons()).toEqual(['All 6', 'Pull 2', 'Push 2', 'Legs 1', 'Supersets 1'])
    fireEvent.click(journal.getByRole('button', { name: 'Pull 2' }))
    expect(journal.getByRole('button', { name: 'Pull 2' })).toHaveAttribute('aria-pressed', 'true')
    expect(months()).toEqual([
      ['November1 session', true],
      ['October1 session', false],
    ])
    expect(journal.queryByText('Day 6')).toBeNull()
  })

  it('a day from the app has what I did in it, and never my private remarks', async () => {
    const app = appSessions().map((s) => (s.block === '7-12' ? { ...s, status: 'done', loggedAt: '2026-12-23' } : s))
    keep(log([...app, { ...appSessions()[9], _id: 'new', day: 13, order: 13, block: '13-13' }]))
    const { container } = draw()
    const day = region('The journal').getByText('Day 7').closest('details')!
    await waitFor(() => expect(day).toHaveTextContent('Weighted pull ups 6/5/4 at +12.5 kg'))
    expect(day).toHaveTextContent('Volume: Sample rows 11×2 sets')
    expect(container.innerHTML).not.toContain('a private')
  })
})

describe('the drawings', () => {
  it('no two things on a page have the same id', () => {
    keep()
    draw(null, <HomePage />)
    draw()
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
    expect(ids).toEqual([...new Set(ids)])
  })
})
