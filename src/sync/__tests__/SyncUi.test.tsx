import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import HomePage from '../../home/HomePage'
import { conanList } from '../../lists/conan/model'
import { TicksFooter } from '../../lists/conan/components/TicksFooter'
import { emptyState } from '../../lists/conan/state'
import { ListsNav } from '../../shared/ListsNav'
import type { SyncEngine, SyncView } from '../engine'
import { SyncProvider } from '../SyncProvider'

vi.hoisted(() => vi.setSystemTime(new Date('2026-12-23T12:00:00')))

const peter = { uid: 'peter', name: 'Peter Mina' }
const SIGN_IN = 'Sign in with Google to keep my ticks on every device'

/** An engine whose state the test sets by hand. */
function stubEngine(start: Partial<SyncView> = {}) {
  let view: SyncView = { status: 'off', user: null, conflict: null, message: '', ...start }
  const listeners = new Set<() => void>()
  const engine: SyncEngine = {
    view: () => view,
    subscribe: (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    start: vi.fn(async () => {}),
    preload: vi.fn(),
    signIn: vi.fn(async () => {}),
    signOut: vi.fn(async () => {}),
    choose: vi.fn(async () => {}),
    stop: vi.fn(),
  }
  const set = (patch: Partial<SyncView>) =>
    act(() => {
      view = { ...view, ...patch }
      listeners.forEach((fn) => fn())
    })
  return { engine, set }
}

const renderWith = (engine: SyncEngine | null, page: ReactNode) =>
  render(
    <SyncProvider engine={engine}>
      <MemoryRouter>{page}</MemoryRouter>
    </SyncProvider>,
  )

afterEach(() => vi.restoreAllMocks())

describe('signing in, on the home page', () => {
  it('no config: no sign-in link and no account bar', () => {
    renderWith(null, <HomePage />)
    expect(screen.queryByRole('button', { name: SIGN_IN })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull()
    expect(screen.getByText(/Your ticks are saved in your own browser\.$/)).toBeInTheDocument()
  })

  it('signed out: the footer link calls signIn and preloads on focus', () => {
    const { engine } = stubEngine()
    renderWith(engine, <HomePage />)
    const link = screen.getByRole('button', { name: SIGN_IN })
    fireEvent.focus(link)
    expect(engine.preload).toHaveBeenCalled()
    fireEvent.click(link)
    expect(engine.signIn).toHaveBeenCalledTimes(1)
    expect(engine.start).toHaveBeenCalled()
  })

  it('a sign-in message shows under the link', () => {
    const { engine } = stubEngine({
      status: 'not-owner',
      message: 'This sign-in is only for Peter. Your ticks stay in this browser.',
    })
    renderWith(engine, <HomePage />)
    expect(screen.getByText('This sign-in is only for Peter. Your ticks stay in this browser.')).toBeInTheDocument()
  })

  it('signed in: name, "Saved to your account" and Sign out', () => {
    const { engine } = stubEngine({ status: 'saved', user: peter, message: 'Saved to your account' })
    renderWith(engine, <HomePage />)
    expect(screen.getByText('Peter Mina')).toBeInTheDocument()
    expect(screen.getByText('Saved to your account')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: SIGN_IN })).toBeNull()
    expect(screen.getByText(/Your ticks are saved in this browser and in your account\.$/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(engine.signOut).toHaveBeenCalled()
  })

  it('setup: shows the account id to finish the setup', () => {
    const msg = "Signed in, but syncing isn't switched on yet. Your account id is abc123."
    const { engine } = stubEngine({ status: 'setup', user: peter, message: msg })
    renderWith(engine, <HomePage />)
    expect(screen.getByText(msg)).toBeInTheDocument()
  })
})

describe('on a list page', () => {
  it('offline line on a list page', () => {
    const offline = "Offline. Your ticks are saved on this device and will go to your account when you're back online."
    const { engine, set } = stubEngine({ status: 'saved', user: peter, message: 'Saved to your account' })
    renderWith(engine, <ListsNav current="english-log" />)
    expect(screen.getByText('Saved to your account')).toBeInTheDocument()
    set({ status: 'offline', message: offline })
    expect(screen.getByText(offline)).toBeInTheDocument()
  })

  it('shows no line when not signed in', () => {
    const { engine } = stubEngine()
    renderWith(engine, <ListsNav current="english-log" />)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('Clear asks about the account only when signed in', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const footer = <TicksFooter list={conanList} state={emptyState} setState={() => {}} />

    const off = renderWith(stubEngine().engine, footer)
    fireEvent.click(screen.getByRole('button', { name: 'Clear my ticks' }))
    expect(confirm).toHaveBeenLastCalledWith('Clear all your ticks on this page?')
    off.unmount()

    renderWith(stubEngine({ status: 'saved', user: peter }).engine, footer)
    fireEvent.click(screen.getByRole('button', { name: 'Clear my ticks' }))
    expect(confirm).toHaveBeenLastCalledWith(
      'Clear all your ticks on this page? This also clears them in your account.',
    )
  })
})

describe('which ticks to keep', () => {
  const conan = (...eps: number[]) => ({ watched: Object.fromEntries(eps.map((e) => [String(e), true])) })
  const english = (...names: string[]) => ({
    entries: names.map((name, i) => ({ id: `e${i}`, kind: 'movie', name, seasons: [1], watched: [] })),
  })
  const conflict = {
    keys: ['conan-pace-v1', 'english-log-v1'] as const,
    account: { 'conan-pace-v1': conan(1, 2), 'english-log-v1': english('Up', 'Big') },
    browser: { 'conan-pace-v1': conan(1), 'english-log-v1': english('Up') },
  }

  it("the dialog shows each list's count and each button calls choose", () => {
    const { engine } = stubEngine({ status: 'ask', user: peter, conflict: { ...conflict, keys: [...conflict.keys] } })
    renderWith(engine, <HomePage />)
    const dialog = screen.getByRole('dialog', { name: 'Which ticks should I keep?' })
    const account = within(dialog).getByRole('button', { name: /Keep my account's ticks/ })
    const browser = within(dialog).getByRole('button', { name: /Use this browser's ticks/ })
    expect(account).toHaveTextContent('Conan Pace: 2 ticks, English Log: 2 things')
    expect(browser).toHaveTextContent('Conan Pace: 1 tick, English Log: 1 thing')
    expect(account).toHaveFocus()
    fireEvent.click(account)
    expect(engine.choose).toHaveBeenCalledWith('account')
    fireEvent.click(browser)
    expect(engine.choose).toHaveBeenCalledWith('browser')
  })

  it('"Not now" signs out and changes nothing', () => {
    const { engine } = stubEngine({ status: 'ask', user: peter, conflict: { ...conflict, keys: [...conflict.keys] } })
    renderWith(engine, <HomePage />)
    fireEvent.click(screen.getByRole('button', { name: 'Not now, sign out' }))
    expect(engine.signOut).toHaveBeenCalled()
    expect(engine.choose).not.toHaveBeenCalled()
  })
})
