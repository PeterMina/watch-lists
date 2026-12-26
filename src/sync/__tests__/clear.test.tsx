import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentType } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Bible from '../../lists/bible/Bible'
import BootdevLog from '../../lists/bootdev/BootdevLog'
import BrilliantLog from '../../lists/brilliant/BrilliantLog'
import ConanPace from '../../lists/conan/ConanPace'
import DeepstashLog from '../../lists/deepstash/DeepstashLog'
import Elnaharda from '../../lists/elnaharda/Elnaharda'
import EnglishLog from '../../lists/english/EnglishLog'
import MarvelPace from '../../lists/marvel/MarvelPace'
import OnePaceLog from '../../lists/one-pace/OnePaceLog'
import { onePaceList } from '../../lists/one-pace/model'
import { readStored, writeStored } from '../../shared/storage'
import type { Cloud } from '../cloud'
import { createSyncEngine, type SyncEngine } from '../engine'
import type { ListKey } from '../lists'
import { SyncProvider } from '../SyncProvider'

vi.hoisted(() => vi.setSystemTime(new Date('2026-12-23T12:00:00')))

const RECORD = 'watch-lists-sync-v1'
const NOW = ' This also clears them in your account.'
const NEXT_TIME = ' This also clears them in your account the next time you sign in here.'
const ASK = 'Clear all your ticks on this page?'

type Page = { key: ListKey; page: ComponentType; button: string; ask: string; ticked: object }
const pages: [string, Page][] = [
  [
    'Conan Pace',
    { key: 'conan-pace-v1', page: ConanPace, button: 'Clear my ticks', ask: ASK, ticked: { watched: { 1: true } } },
  ],
  [
    'One Pace Log',
    {
      key: 'onepace-log-v1',
      page: OnePaceLog,
      button: 'Clear all ticks',
      ask: "Clear every tick? This can't be undone.",
      ticked: { watched: [onePaceList.items[0].id] },
    },
  ],
  [
    'Marvel Pace',
    {
      key: 'marvel-pace-v1',
      page: MarvelPace,
      button: 'Clear my ticks',
      ask: ASK,
      ticked: { watched: ['iron-man'] },
    },
  ],
  [
    'English Log',
    {
      key: 'english-lessons-v1',
      page: EnglishLog,
      button: 'Clear my ticks',
      ask: ASK,
      ticked: { watched: ['oqrPZN-edPU'], last: 'oqrPZN-edPU' },
    },
  ],
  [
    'Boot.dev Log',
    {
      key: 'bootdev-log-v1',
      page: BootdevLog,
      button: 'Clear my ticks',
      ask: ASK,
      ticked: { watched: ['learn-git/setup'] },
    },
  ],
  [
    'Brilliant Log',
    {
      key: 'brilliant-log-v1',
      page: BrilliantLog,
      button: 'Clear my ticks',
      ask: ASK,
      ticked: { watched: ['thinking-in-python'], last: 'python' },
    },
  ],
  [
    'Deepstash Log',
    {
      key: 'deepstash-log-v1',
      page: DeepstashLog,
      button: 'Clear my shelf',
      ask: 'Clear your shelf? Every book goes back to To read, and the books you added are removed.',
      ticked: { finished: [], reading: [], last: '', added: ['The Hobbit'] },
    },
  ],
  [
    'النهاردة',
    {
      key: 'elnaharda-v1',
      page: Elnaharda,
      button: 'Clear my ticks',
      ask: ASK,
      ticked: { watched: ['4-15'] },
    },
  ],
  [
    'الكتاب المقدس',
    {
      key: 'holy-bible-v1',
      page: Bible,
      button: 'Clear my ticks',
      ask: ASK,
      ticked: { watched: ['50-3'], last: '50' },
    },
  ],
]

const engines: SyncEngine[] = []
/** The real engine. Its account never answers, so a browser that was signed in stays "connecting". */
function draw({ page: Page }: Page) {
  const engine = createSyncEngine({ loadCloud: () => new Promise<Cloud>(() => {}), ownerUid: 'peter' })
  engines.push(engine)
  render(
    <SyncProvider engine={engine}>
      <MemoryRouter>
        <Page />
      </MemoryRouter>
    </SyncProvider>,
  )
  return engine
}

/** This browser synced the list before; `signedIn`: and it's still signed in. */
function syncedBefore({ key, ticked }: Page, signedIn: boolean) {
  localStorage.setItem(`${RECORD}:${key}`, JSON.stringify({ uid: 'peter', rev: 3, data: ticked }))
  if (signedIn) localStorage.setItem(RECORD, JSON.stringify({ uid: 'peter', name: 'Peter Mina' }))
}

afterEach(() => {
  engines.splice(0).forEach((e) => e.stop())
  vi.restoreAllMocks()
})

describe.each(pages)('the Clear question on %s', (_name, p) => {
  const clear = () => fireEvent.click(screen.getByRole('button', { name: p.button }))

  it('never signed in here: only asks about this page', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    writeStored(p.key, p.ticked)
    draw(p)
    clear()
    expect(confirm).toHaveBeenLastCalledWith(p.ask)
  })

  it('signed out: says the account is cleared at the next sign-in, and No changes nothing', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    writeStored(p.key, p.ticked)
    syncedBefore(p, false)
    draw(p)
    clear()
    expect(confirm).toHaveBeenLastCalledWith(p.ask + NEXT_TIME)
    expect(readStored(p.key)).toEqual(p.ticked)
  })

  it('still connecting: says the account is cleared too', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    writeStored(p.key, p.ticked)
    syncedBefore(p, true)
    const engine = draw(p)
    expect(engine.view().status).toBe('starting')
    clear()
    expect(confirm).toHaveBeenLastCalledWith(p.ask + NOW)
  })

  it('signed out while the page is open: the question changes with it', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    writeStored(p.key, p.ticked)
    syncedBefore(p, true)
    draw(p)
    // signed out in another tab
    act(() => {
      localStorage.removeItem(RECORD)
      window.dispatchEvent(new StorageEvent('storage', { key: RECORD, newValue: null }))
    })
    clear()
    expect(confirm).toHaveBeenLastCalledWith(p.ask + NEXT_TIME)
  })
})
