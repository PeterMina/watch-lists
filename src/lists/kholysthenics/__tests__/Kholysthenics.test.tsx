// Draws the Kholysthenics page with made-up workouts: what I see, and what everyone else sees.

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../App'
import HomePage from '../../../home/HomePage'
import { writeStored } from '../../../shared/storage'
import type { Cloud } from '../../../sync/cloud'
import { createSyncEngine, type SyncEngine, type SyncView } from '../../../sync/engine'
import { SyncProvider } from '../../../sync/SyncProvider'
import Kholysthenics from '../Kholysthenics'
import { STORAGE_KEY } from '../state'
import { fileText } from '../training'
import { day10Done, keepLog, sampleSessions } from './sample'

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
    account: () => null,
    stop: () => {},
  }
}
const draw = (engine: SyncEngine | null = null, page: ReactNode = <Kholysthenics />) =>
  render(
    <SyncProvider engine={engine}>
      <MemoryRouter>{page}</MemoryRouter>
    </SyncProvider>,
  )
const blockDone = () =>
  sampleSessions().map((s) => (s.block === '7-12' ? { ...s, status: 'done' as const, loggedAt: '2026-12-23' } : s))
/** A new block after the finished one */
const nextBlock = () => ({ ...sampleSessions()[9], _id: 'new', day: 13, order: 13, block: '13-13' })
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
  beforeEach(() => keepLog())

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
    expect(html).not.toMatch(
      /Weighted|weighted pull|Day \d|Sample|private rem|private rea|\+17\.5|17\.5 kg|since October/,
    )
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

it.each([
  ['/watch-lists/kholysthenics', /^Day 10$/],
  ['/watch-lists/', /Day 10, Pull: weighted pull ups at \+17\.5 kg/],
  ['/watch-lists/kholysthenics/log', /^Skill first$/],
])('my numbers are there when I open %s', (path, text) => {
  vi.stubEnv('BASE_URL', '/watch-lists/')
  window.history.replaceState(null, '', path)
  keepLog()
  render(<App />)
  expect(screen.getAllByText(text).length).toBeGreaterThan(0)
  window.history.replaceState(null, '', '/')
  vi.unstubAllEnvs()
})

describe('a visitor', () => {
  it('sees what it is, how it works, and the code', () => {
    draw(engineWith({}))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Kholysthenics')
    expect(screen.getByText(/My numbers are private\./)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See the code' })).toHaveAttribute(
      'href',
      expect.stringContaining('https://github.com/PeterMina/watch-lists'),
    )
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Every session is a mark',
      'Three full sets earn more weight',
      'Miss a day, owe nothing',
    ])
    // nothing to log, load or save
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(screen.queryByRole('link', { name: /day/ })).toBeNull()
  })
})

describe('me, with no workouts here yet', () => {
  it.each<[string, Partial<SyncView>, RegExp, boolean]>([
    ['nothing in my account', { status: 'saved', user: me }, /I load my log file once/, true],
    ['still asking', { status: 'starting', user: me }, /Getting my workouts from my account/, false],
    ['offline', { status: 'offline', user: me }, /I'm offline/, false],
  ])('%s', (_name, view, text, loads) => {
    draw(engineWith(view))
    expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Load my log file' }) !== null).toBe(loads)
  })
})

describe('my log as a file', () => {
  const pick = async (text: string) => {
    const input = screen.getByTestId('load-log')
    fireEvent.change(input, { target: { files: [new File([text], 'log.json')] } })
    await waitFor(() => expect(document.querySelector('.answer')).not.toBeEmptyDOMElement())
    return document.querySelector('.answer')!
  }
  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  const stored = () => localStorage.getItem(STORAGE_KEY)

  it('comes in the first time, after I say so', async () => {
    draw()
    const answer = await pick(fileText(sampleSessions()))
    expect(answer).toHaveTextContent('This file has 12 sessions: 8 done, 1 skipped and 3 planned. Load them?')
    expect(stored()).toBeNull()
    press('Load')
    expect(JSON.parse(stored()!)).toEqual({ sessions: sampleSessions() })
    expect(region('Next session').getByRole('heading')).toHaveTextContent('Day 10 Pull')
  })

  it('my next block comes in after this one', async () => {
    keepLog()
    draw()
    const answer = await pick(fileText([...sampleSessions(), nextBlock()]))
    expect(answer).toHaveTextContent('This file has 1 new session, day 13. Load it?')
    press('Not now')
    expect(answer).toHaveTextContent('Nothing changed.')
    expect(JSON.parse(stored()!)).toEqual({ sessions: sampleSessions() })
    await pick(fileText([...sampleSessions(), nextBlock()]))
    press('Load')
    expect(answer).toHaveTextContent('Loaded. Day 10 Pull is next.')
    expect(JSON.parse(stored()!)).toEqual({ sessions: [...sampleSessions(), nextBlock()] })
  })

  it.each([
    ['hello', 'This file is not a training log. Nothing changed.'],
    [fileText(sampleSessions()), 'Nothing new in this file. Nothing changed.'],
  ])('says why nothing comes in', async (text, says) => {
    keepLog()
    draw()
    expect(await pick(text)).toHaveTextContent(says)
    expect(screen.queryByRole('button', { name: 'Load' })).toBeNull()
  })

  it('a day I log while the question is open stays logged', async () => {
    keepLog()
    draw()
    await pick(fileText([...sampleSessions(), nextBlock()]))
    act(() => writeStored(STORAGE_KEY, { sessions: day10Done() }, 'cloud'))
    press('Load')
    expect(JSON.parse(stored()!)).toEqual({ sessions: [...day10Done(), nextBlock()] })
  })

  it('goes out exactly as the plans are made from', async () => {
    keepLog()
    const blobs: Blob[] = []
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: (b: Blob) => (blobs.push(b), 'blob:x'), revokeObjectURL: () => {} }),
    )
    const names: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download)
    })
    draw()
    press('Save my log to a file')
    expect(names).toEqual(['kholysthenics-2026-12-24.json'])
    expect(await blobs[0].text()).toBe(fileText(sampleSessions()))
    expect(
      region('My next block').getByText(/^Saved 12 sessions to "kholysthenics-2026-12-24.json"/),
    ).toBeInTheDocument()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
})

describe('the next session', () => {
  it('says what to do, and where to log it', () => {
    keepLog()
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
    expect(next.getByRole('link', { name: 'Start day 10' })).toHaveAttribute('href', '/kholysthenics/log')
    expect(screen.getByRole('img', { name: '17.5 kg of plates on a chain' })).toBeInTheDocument()
  })

  it('a block that is finished says so', () => {
    keepLog(blockDone())
    draw()
    const next = region('Next session')
    expect(next.getByRole('heading')).toHaveTextContent('Block done')
    expect(next.getByRole('link', { name: 'Load my next block' })).toHaveAttribute('href', '#file')
  })

  it('follows my other tabs and my account while the page is open', () => {
    keepLog()
    draw()
    act(() => writeStored(STORAGE_KEY, { sessions: day10Done() }, 'cloud'))
    expect(region('Next session').getByRole('heading')).toHaveTextContent('Day 11 Supersets')
    act(() => {
      keepLog()
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }))
    })
    expect(region('Next session').getByRole('heading')).toHaveTextContent('Day 10 Pull')
  })
})

describe('all my sessions', () => {
  it('a chalk mark for each one, by month', () => {
    keepLog()
    draw()
    const marks = region('8 sessions since October')
    expect(marks.getAllByRole('listitem').map((m) => m.textContent)).toEqual(['October 2', 'November 4', 'December 2'])
    const strokes = [...document.querySelectorAll('.marks .tally')].map((t) => t.querySelectorAll('path').length)
    expect(strokes).toEqual([2, 4, 2])
  })

  it('the block, session by session', () => {
    keepLog()
    draw()
    const block = region('Days 7 to 12')
    expect(block.getByText('This block has 6 sessions. 2 are done, 1 was skipped and 3 are left.')).toBeInTheDocument()
    const rows = block.getAllByRole('listitem')
    expect(rows.map((r) => r.textContent)).toEqual([
      '7PullWeighted pull ups 6/5/4 at +12.5 kg20 DecemberMy notea private remark',
      '8LegsSkippedMy notea private reason',
      '9PushWeighted dips 6/6/6 at +17.5 kg23 DecemberMy notea private remark',
      '10PullWeighted pull ups at +17.5 kgNext',
      '11SupersetsSample hold, tuck',
      '12LegsPistol squat',
    ])
    expect(rows[3]).toHaveClass('now')
    expect(rows[3]).toHaveAttribute('aria-current', 'true')
  })

  it('my best lifts', () => {
    keepLog()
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
    keepLog()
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
    keepLog()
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

  it('a day I logged has what I did in it, and my note', () => {
    keepLog([...blockDone(), nextBlock()])
    draw()
    const day = region('The journal').getByText('Day 7').closest('details')!
    expect(day).toHaveTextContent('Weighted pull ups 6/5/4 at +12.5 kg')
    expect(day).toHaveTextContent('Volume: Sample rows 11×2 sets')
    expect(day).toHaveTextContent('a private remark')
  })
})

describe('my notes', () => {
  it('are closed until I open them', () => {
    keepLog()
    draw()
    const notes = [...document.querySelectorAll<HTMLDetailsElement>('.remark')]
    expect(notes).toHaveLength(3)
    expect(notes.some((n) => n.open)).toBe(false)
  })
})

describe('the drawings', () => {
  it('no two things on a page have the same id', () => {
    keepLog()
    draw(null, <HomePage />)
    draw()
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
    expect(ids).toEqual([...new Set(ids)])
  })
})
