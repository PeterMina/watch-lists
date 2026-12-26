// This list is only for me: a visitor doesn't learn that it's there, on any page or at its own address.

import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Pages } from '../../../App'
import type { SyncEngine, SyncView } from '../../../sync/engine'
import { SyncProvider } from '../../../sync/SyncProvider'
import { STORAGE_KEY } from '../state'

vi.mock('../../../sync/config', () => ({ syncConfig: null }))

const me = { uid: 'peter', name: 'Peter Mina' }
const NAME = 'الكتاب المقدس'

function engineWith(first: Partial<SyncView>) {
  let v: SyncView = { status: 'off', user: null, message: '', ...first }
  const heard = new Set<() => void>()
  const engine: SyncEngine = {
    view: () => v,
    subscribe: (f) => {
      heard.add(f)
      return () => heard.delete(f)
    },
    start: async () => {},
    preload: () => {},
    signIn: async () => {},
    signOut: async () => {},
    clearReaches: () => null,
    account: () => null,
    stop: () => {},
  }
  const become = (next: Partial<SyncView>) =>
    act(() => {
      v = { status: 'off', user: null, message: '', ...next }
      heard.forEach((f) => f())
    })
  return { engine, become }
}
function open(path: string, view: Partial<SyncView>) {
  const { engine, become } = engineWith(view)
  const page = render(
    <SyncProvider engine={engine}>
      <MemoryRouter initialEntries={[path]}>
        <Pages />
      </MemoryRouter>
    </SyncProvider>,
  )
  return { ...page, become }
}

beforeEach(() => {
  document.title = ''
  // a browser that was mine: my ticks stay in it after I sign out
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ watched: ['50-1', '50-2'], last: '50' }))
  const today = new Date()
  const day = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-')
  localStorage.setItem('streak-v1', JSON.stringify({ days: [`${day} bib abc`] }))
})

describe.each<[string, Partial<SyncView>]>([
  ['signed out', {}],
  ['still finding out who it is', { status: 'starting' }],
  ['not my account', { status: 'not-owner', message: 'Not this account' }],
])('a visitor: %s', (_who, view) => {
  it.each(['/', '/elnaharda', '/my-courses', '/projects'])('finds nothing about it on %s', (path) => {
    const { container } = open(path, view)
    expect(container.innerHTML).not.toMatch(/holy-bible|الكتاب المقدس|Luka|لوقا|Bible/)
    expect(document.title).not.toContain(NAME)
  })

  it('gets the same words at its address as at any wrong one', () => {
    const wrong = open('/no-such-page', view)
    const html = wrong.container.innerHTML
    const title = document.title
    wrong.unmount()
    const { container } = open('/holy-bible', view)
    expect(container.innerHTML).toBe(html)
    expect(container).toHaveTextContent("That page isn't here")
    expect(document.title).toBe(title)
  })
})

describe.each<[string, Partial<SyncView>]>([
  ['signed in', { status: 'saved', user: me, message: 'Saved' }],
  ['offline', { status: 'offline', user: me, message: 'Offline' }],
  ['a browser that knows me, still connecting', { status: 'starting', user: me }],
])('me: %s', (_who, view) => {
  it('has it on the home page and in the menu', () => {
    const home = open('/', view)
    expect(document.querySelector('.world.w-holy-bible')).toHaveAttribute('href', '/holy-bible')
    // its card comes when I open the group. A build with no sign-in has the page with every card.
    const faith = screen.queryByRole('button', { name: 'Faith' })
    if (faith) fireEvent.click(faith)
    expect(screen.getByRole('link', { name: `Open ${NAME}` })).toHaveAttribute('href', '/holy-bible')
    home.unmount()
    open('/elnaharda', view)
    expect(screen.getByRole('link', { name: NAME })).toHaveAttribute('href', '/holy-bible')
  })

  it('opens at its address', () => {
    open('/holy-bible', view)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(NAME)
  })
})

it('goes away the moment I sign out, also from the name of the tab', () => {
  const { container, become } = open('/holy-bible', { status: 'saved', user: me })
  expect(document.title).toContain(NAME)
  become({})
  expect(container).toHaveTextContent("That page isn't here")
  expect(document.title).not.toContain(NAME)
  become({ status: 'saved', user: me })
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(NAME)
})
