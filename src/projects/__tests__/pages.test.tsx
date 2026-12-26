import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import HomePage from '../../home/HomePage'
import type { Account, SyncEngine, SyncView } from '../../sync/engine'
import type { Cloud } from '../../sync/cloud'
import { SyncProvider } from '../../sync/SyncProvider'
import type { Story } from '../model'
import ProjectsPage from '../ProjectsPage'
import StoryPage from '../StoryPage'
import { fakeStore } from './fakeStore'
import { allPictures, dataOf, fileText, pictureId, shed, shedCard, site, webp } from './sample'

vi.hoisted(() => vi.setSystemTime(new Date('2026-12-25T12:00:00')))

const peter = { uid: 'me', name: 'Peter Mina' }

/** An engine whose sign-in the test turns on and off by hand. */
function signIn(fake: ReturnType<typeof fakeStore> | null, start: Partial<SyncView> = {}) {
  let view: SyncView = { status: 'off', user: null, message: '', ...start }
  let account: Account | null = null
  const listeners = new Set<() => void>()
  const set = (on: boolean, patch: Partial<SyncView>) => {
    account = on && fake ? (account ?? { cloud: { stories: fake.store } as Cloud, uid: 'me' }) : null
    view = { ...view, ...patch }
    listeners.forEach((fn) => fn())
  }
  const engine: SyncEngine = {
    view: () => view,
    subscribe: (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    start: async () => {},
    preload: () => {},
    signIn: async () => {},
    signOut: async () => act(() => set(false, { status: 'off', user: null })),
    clearReaches: () => null,
    account: () => account,
    stop: () => {},
  }
  if (fake && !start.status) set(true, { status: 'saved', user: peter })
  return { engine, set: (on: boolean, patch: Partial<SyncView>) => act(() => set(on, patch)) }
}

const visitor = () => signIn(null)
const mineFrom = (...stories: Story[]) =>
  fakeStore(Object.fromEntries(stories.map((s) => [s.id, dataOf(s)])), allPictures)

const open = (path: string, { engine }: { engine: SyncEngine | null }) =>
  render(
    <SyncProvider engine={engine}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:id/:n?" element={<StoryPage />} />
        </Routes>
      </MemoryRouter>
    </SyncProvider>,
  )

const link = (name: string | RegExp) => screen.getByRole('link', { name })
const blocks = () => within(screen.getByRole('region', { name: 'My projects, day by day' }))
/** How many days each break in the skyline folds away */
const breaks = () => [...document.querySelectorAll<HTMLElement>('.quiet')].map((b) => parseInt(b.title))
const pageText = () => document.body.textContent
const OPEN = ['This site', 'Sport and games', 'My name online']
const groups = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
const group = (name: string) => screen.getByRole('region', { name })
/** Presses the name of a group, so its cards come */
const openGroup = (...names: string[]) => names.forEach((name) => fireEvent.click(screen.getByRole('button', { name })))

let freed: string[] = []
beforeEach(() => {
  let n = 0
  freed = []
  URL.createObjectURL = vi.fn(() => `blob:picture-${++n}`)
  URL.revokeObjectURL = vi.fn((url: string) => void freed.push(url))
})
afterEach(() => {
  vi.useRealTimers()
  vi.setSystemTime(new Date('2026-12-25T12:00:00'))
  vi.restoreAllMocks()
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
})

describe('the two tabs', () => {
  it('stand on both pages, and say where I am', () => {
    open('/', visitor())
    expect(link('My lists')).toHaveAttribute('aria-current', 'page')
    expect(link('Projects')).not.toHaveAttribute('aria-current')
    fireEvent.click(link('Projects'))
    expect(screen.getByRole('heading', { level: 1, name: "What I'm making" })).toBeInTheDocument()
    expect(link('Projects')).toHaveAttribute('aria-current', 'page')
    fireEvent.click(link('My lists'))
    expect(screen.getByRole('heading', { level: 1, name: "What I'm watching and learning" })).toBeInTheDocument()
  })
})

describe('the Projects page, for anyone', () => {
  it('has three groups, and a poster in them for each open project', () => {
    open('/projects', visitor())
    expect(groups()).toEqual(OPEN)
    const posters = (name: string) => within(screen.getByRole('navigation', { name })).getAllByRole('link')
    expect(OPEN.map((name) => posters(name).map((a) => a.querySelector('.name')!.textContent))).toEqual([
      ["What I'm watching and learning", 'Conan Pace', 'One Pace Log'],
      ['Kholysthenics', 'Volleyball AI', 'StepUp to ChessUp'],
      ['Peter Mina, the channel', 'My GitHub profile'],
    ])
    // one stands open, and says what it is. It goes to where the project is.
    const site = posters('This site')[0]
    expect(site).toHaveClass('on')
    expect(site).toHaveTextContent(/This site\. Ten lists in one place\..*26 steps$/)
    expect(site).toHaveAttribute('href', 'https://github.com/PeterMina/watch-lists')
    expect(posters('This site')[1]).toHaveAttribute('href', '/conan-pace')
    expect(within(group('This site')).getByText('53 steps')).toBeInTheDocument()
  })

  it('has a card for each of them in the open groups, with where to find it', () => {
    open('/projects', visitor())
    openGroup(...OPEN)
    expect(screen.getAllByRole('article')).toHaveLength(8)
    expect(link('See the code')).toHaveAttribute('href', 'https://github.com/PeterMina/watch-lists')
    expect(link('Open Conan Pace')).toHaveAttribute('href', '/conan-pace')
    expect(link('Open One Pace Log')).toHaveAttribute('href', '/one-pace-log')
    expect(link('Open the channel')).toHaveAttribute('href', 'https://youtube.com/@thepetermina')
    expect(link('Open the profile')).toHaveAttribute('href', 'https://github.com/PeterMina')
    expect(link('Open Kholysthenics')).toHaveAttribute('href', '/kholysthenics')
    expect(screen.getAllByRole('link', { name: 'See the project' }).map((a) => a.getAttribute('href'))).toEqual([
      'https://petermina.github.io/projects/volleyball-ai/',
      'https://petermina.github.io/projects/stepup/',
    ])
  })

  it('has a block for each step, and nothing to open or read behind it', () => {
    open('/projects', visitor())
    expect(screen.getByText('106 steps in 89 days,')).toBeInTheDocument()
    expect(document.querySelectorAll('.block')).toHaveLength(106)
    expect(blocks().queryAllByRole('link')).toHaveLength(0)
    expect(pageText()).not.toMatch(/Read the story|Last episode|only you|My other projects|from a file|my account/)
  })

  it('folds the quiet weeks between the blocks, and says where each month begins', () => {
    open('/projects', visitor())
    expect(breaks()).toEqual([6, 3, 9, 38, 6, 4, 3])
    expect([...document.querySelectorAll('.month')].map((m) => m.textContent).filter(Boolean)).toEqual([
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ])
  })

  it('looks the same on a build with no sign-in at all, and for a sign-in that is not mine', () => {
    open('/projects', { engine: null })
    const plain = document.body.innerHTML
    document.body.innerHTML = ''
    open('/projects', signIn(null, { status: 'not-owner', message: 'This sign-in is only for Peter.' }))
    expect(document.body.innerHTML).toBe(plain)
  })
})

describe('the Projects page, for me', () => {
  it('adds my own projects, with their card and picture from my account', async () => {
    open('/projects', signIn(mineFrom(site, shed)))
    fireEvent.click(await screen.findByRole('button', { name: 'My other projects' }))
    const mine = screen.getByRole('heading', { name: 'The garden shed' }).closest('article')!
    expect(mine).toHaveTextContent('A shed for the bikes, one plank at a time.')
    expect(mine.style.getPropertyValue('--bg')).toBe('#33451f')
    await waitFor(() =>
      expect(mine.querySelector<HTMLElement>('.pic')!.style.backgroundImage).toContain('blob:picture-1'),
    )
  })

  it('has a poster for each of them, in the group its card names, and it opens the last episode', async () => {
    const inGarden = { ...shed, card: { ...shedCard, group: 'In the garden' } }
    open('/projects', signIn(mineFrom(site, inGarden)))
    const poster = await screen.findByRole('link', { name: /^The garden shedA roof that leaks2 episodes$/ })
    expect(poster).toHaveAttribute('href', '/projects/shed/2')
    expect(groups()).toEqual([...OPEN, 'In the garden'])
    expect(group('In the garden')).toHaveTextContent('2 episodes, only you')
    expect(link(/^What I'm watching and learning/)).toHaveAttribute('href', '/projects/site/3')
    await waitFor(() => expect(poster.innerHTML).toContain('blob:picture-1'))
  })

  it('a block is an episode, on its day, and opens it', async () => {
    open('/projects', signIn(mineFrom(site, shed)))
    const roof = await screen.findByRole('link', { name: '5 December, The garden shed, episode 2: A roof that leaks' })
    expect(roof).toHaveAttribute('href', '/projects/shed/2')
    // the site's story here has 3 episodes, so its blocks are 3 and not the 26 steps in the code
    expect(document.querySelectorAll('.block')).toHaveLength(106 - 26 + 3 + 2)
    fireEvent.click(roof)
    expect(await screen.findByRole('heading', { level: 2, name: 'A roof that leaks' })).toBeInTheDocument()
  })

  it('my stories fill some of the quiet days, and no old break stays between the new ones', async () => {
    open('/projects', signIn(mineFrom(site, shed)))
    await screen.findByText('The garden shed')
    // the shed and the site's story join 30 November with 8 December
    expect(breaks()).toEqual([6, 3, 9, 38, 4, 3])
  })

  it('more days than there is room for numbers: only every second day says its date', async () => {
    const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2027, 0, i + 1)).toISOString().slice(0, 10))
    const long = { ...shed, episodes: days.map((day) => ({ ...shed.episodes[0], day })) }
    open('/projects', signIn(mineFrom(long)))
    await screen.findByText('The garden shed')
    const dates = [...document.querySelectorAll('.date')].slice(-60)
    expect(dates.slice(0, 6).map((d) => d.textContent)).toEqual(['1', '', '3', '', '5', ''])
    // a phone shows half of those
    expect(dates.slice(0, 6).map((d) => d.classList.contains('second'))).toEqual([
      false,
      false,
      true,
      true,
      false,
      false,
    ])
  })

  it('says how long each story is, and what the last episode was', async () => {
    open('/projects', signIn(mineFrom(site)))
    await screen.findByText('A made-up third day')
    openGroup('This site')
    expect(link('Read the story, 3 episodes')).toHaveAttribute('href', '/projects/site/1')
    expect(link('A made-up third day')).toHaveAttribute('href', '/projects/site/3')
    expect(screen.queryByRole('heading', { name: 'My other projects' })).toBeNull() // none of those are loaded
  })

  it('shows which project a block belongs to while the mouse is on it', async () => {
    open('/projects', signIn(mineFrom(site, shed)))
    const roof = await screen.findByRole('link', { name: /episode 2: A roof that leaks/ })
    fireEvent.mouseOver(roof)
    expect(document.querySelectorAll('.block.lit')).toHaveLength(2)
    expect(screen.getByText('5 December, The garden shed.')).toBeInTheDocument()
    fireEvent.mouseOut(roof)
    expect(document.querySelectorAll('.block.lit')).toHaveLength(0)
    fireEvent.pointerOver(link(/^Conan Pace/), { pointerType: 'mouse' })
    expect(document.querySelectorAll('.block.lit')).toHaveLength(20)
    fireEvent.pointerLeave(screen.getByRole('navigation', { name: 'This site' }))
    openGroup('This site')
    expect(document.querySelectorAll('.block.lit')).toHaveLength(0)
    fireEvent.mouseOver(screen.getByRole('heading', { name: 'Conan Pace' }))
    expect(document.querySelectorAll('.block.lit')).toHaveLength(20)
  })

  it('no internet, or an account that says no: it says so, and the open cards stay', async () => {
    const fake = mineFrom(site)
    fake.state.offline = true
    const me = signIn(fake)
    open('/projects', me)
    expect(await screen.findByText("I'm offline. My stories come back when I'm online.")).toBeInTheDocument()
    expect(groups()).toEqual(OPEN)

    fake.state.offline = false
    fake.state.refused = true
    me.set(true, { status: 'saving' })
    expect(await screen.findByText(/My account didn't give my stories/)).toBeInTheDocument()

    fake.state.refused = false
    me.set(true, { status: 'saved' })
    expect(await screen.findByText('A made-up third day')).toBeInTheDocument()
  })

  it('no internet, and nothing else on the page changes: my stories come when it is back', async () => {
    const fake = mineFrom(site)
    fake.state.offline = true
    open('/projects', signIn(fake))
    await screen.findByText("I'm offline. My stories come back when I'm online.")
    fake.state.offline = false
    fireEvent(window, new Event('online'))
    expect(await screen.findByText('A made-up third day')).toBeInTheDocument()
    expect(pageText()).not.toContain('offline')
  })

  it('a connection that never says it is back: it asks again every half minute, and stops when it has them', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const fake = mineFrom(site)
    fake.state.offline = true
    open('/projects', signIn(fake))
    await screen.findByText("I'm offline. My stories come back when I'm online.")
    fake.state.offline = false
    act(() => vi.advanceTimersByTime(30_000))
    expect(await screen.findByText('A made-up third day')).toBeInTheDocument()
    const asked = fake.calls.length
    act(() => vi.advanceTimersByTime(120_000))
    expect(fake.calls).toHaveLength(asked)
  })

  it('signing out with the mouse on one of my blocks leaves no dim skyline behind', async () => {
    const me = signIn(mineFrom(shed))
    open('/projects', me)
    fireEvent.mouseOver(await screen.findByRole('link', { name: /episode 2: A roof that leaks/ }))
    expect(document.querySelector('.sky')).toHaveAttribute('data-lit')
    me.set(false, { status: 'off', user: null })
    expect(document.querySelector('.sky')).not.toHaveAttribute('data-lit')
  })

  it('while a browser I use is still connecting, it says my stories are coming', () => {
    open('/projects', signIn(fakeStore(), { status: 'starting', user: peter }))
    expect(screen.getByText('Getting my stories from my account…')).toBeInTheDocument()
  })

  it('signing out takes all of it away at once, also the pictures', async () => {
    const me = signIn(mineFrom(site, shed))
    open('/projects', me)
    const mine = await screen.findByRole('navigation', { name: 'My other projects' })
    await waitFor(() => expect(mine.innerHTML).toContain('blob:'))
    me.set(false, { status: 'off', user: null })
    expect(pageText()).not.toMatch(/shed|made-up|Read the story|only you|My other/i)
    expect(document.querySelectorAll('.block')).toHaveLength(106)
    expect(freed).toEqual(['blob:picture-1'])
  })
})

describe('reading a story', () => {
  it('shows one episode, the list of all of them, and the way on', async () => {
    open('/projects/shed/1', signIn(mineFrom(site, shed)))
    expect(await screen.findByRole('heading', { level: 1, name: 'The garden shed' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Four posts in the mud' })).toBeInTheDocument()
    expect(screen.getByText('Episode 1 of 2, 2 December 2026')).toBeInTheDocument()
    expect(screen.getByText('It rained all day.')).toBeInTheDocument()
    expect(await screen.findByRole('img', { name: 'Four posts' })).toHaveAttribute('src', 'blob:picture-1')
    const list = within(screen.getByRole('navigation', { name: 'Episodes' }))
    expect(list.getByRole('link', { current: 'page' })).toHaveTextContent('Four posts in the mud')
    expect(screen.queryByText(/^Before:/)).toBeNull()

    fireEvent.click(link('Next: A roof that leaks'))
    const title = screen.getByRole('heading', { level: 2, name: 'A roof that leaks' })
    expect(title).toHaveFocus()
    expect(screen.queryByText(/^Next:/)).toBeNull()
    expect(link('Before: Four posts in the mud')).toHaveAttribute('href', '/projects/shed/1')
  })

  it('on a phone, a menu goes to any episode', async () => {
    open('/projects/site', signIn(mineFrom(site)))
    const menu = await screen.findByRole('combobox', { name: 'Choose an episode' })
    expect(menu).toHaveValue('1')
    fireEvent.change(menu, { target: { value: '3' } })
    expect(screen.getByRole('heading', { level: 2, name: 'A made-up third day' })).toBeInTheDocument()
    expect(menu).toHaveValue('3')
  })

  it('a picture that does not come says so, and the text stays', async () => {
    const fake = mineFrom(shed)
    fake.account.pictures.clear()
    open('/projects/shed/1', signIn(fake))
    expect(await screen.findByText("This picture didn't load: Four posts")).toBeInTheDocument()
    expect(screen.getByText('It rained all day.')).toBeInTheDocument()
  })

  it('a picture that did not come without internet comes when it is back', async () => {
    const fake = mineFrom(shed)
    open('/projects/shed/1', signIn(fake))
    await screen.findByText('It rained all day.')
    fake.state.offline = true
    fireEvent.click(link(/^Next/))
    await screen.findByText("This picture didn't load: The hole")
    fake.state.offline = false
    fireEvent(window, new Event('online'))
    expect(await screen.findByRole('img', { name: 'The hole' })).toBeInTheDocument()
  })

  it('hears the internet come back from the moment it says a picture is missing', async () => {
    const fake = mineFrom(shed)
    open('/projects/shed/1', signIn(fake))
    await screen.findByText('It rained all day.')
    fake.state.offline = true
    const back = new MutationObserver(() => {
      if (!screen.queryByText("This picture didn't load: The hole")) return
      back.disconnect()
      fake.state.offline = false
      window.dispatchEvent(new Event('online'))
    })
    back.observe(document.body, { childList: true, subtree: true })
    fireEvent.click(link(/^Next/))
    expect(await screen.findByRole('img', { name: 'The hole' })).toBeInTheDocument()
  })

  it("the browser's own history never gets the name of a project only I see", async () => {
    open('/projects/shed/1', signIn(mineFrom(shed)))
    await screen.findByText(shedCard.name)
    expect(document.title).toBe('Projects')
  })

  it('an address with no story or no such episode says so', async () => {
    for (const path of [
      '/projects/boat/1',
      '/projects/shed/3',
      '/projects/shed/0',
      '/projects/shed/x',
      '/projects/shed/1.5',
    ]) {
      const { unmount } = open(path, signIn(mineFrom(shed)))
      expect(await screen.findByText("There's no story at this address."), path).toBeInTheDocument()
      expect(link("See what I'm making")).toHaveAttribute('href', '/projects')
      unmount()
    }
  })

  it('a visitor sees the same words at every address: nothing tells which stories there are', () => {
    const seen = ['/projects/site/1', '/projects/shed/1', '/projects/nothing/9'].map((path) => {
      const { container, unmount } = open(path, visitor())
      const html = container.innerHTML
      expect(screen.getByText("The stories behind my projects only show when I'm signed in.")).toBeInTheDocument()
      unmount()
      return html
    })
    expect(new Set(seen).size).toBe(1)
  })

  it('signing out while a story is open takes it off the screen at once', async () => {
    const me = signIn(mineFrom(shed))
    open('/projects/shed/1', me)
    await screen.findByRole('img', { name: 'Four posts' })
    me.set(false, { status: 'off', user: null })
    expect(pageText()).not.toMatch(/shed|posts|rained/i)
    expect(document.title).toBe('Projects')
    expect(freed).toEqual(['blob:picture-1'])
  })
})

describe('loading my stories from a file', () => {
  const load = (text: string) =>
    fireEvent.change(screen.getByTestId('load-stories'), {
      target: { files: [new File([text], 'my-stories.json', { type: 'application/json' })] },
    })
  const ready = async (fake: ReturnType<typeof fakeStore>) => {
    open('/projects', signIn(fake))
    await waitFor(() => expect(pageText()).not.toContain('Getting my stories'))
  }

  it('starts with an account that has none: it says where to load them', async () => {
    await ready(fakeStore())
    expect(
      screen.getByText("My stories aren't here yet. Load them from a file, at the bottom of this page."),
    ).toBeInTheDocument()
  })

  it('asks first, says what is new, and then shows them', async () => {
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const fake = fakeStore({ site: dataOf({ ...site, episodes: site.episodes.slice(0, 2) }) })
    await ready(fake)
    load(fileText([site, shed], allPictures))
    expect(await screen.findByText('Done. 2 stories with 5 episodes are in your account.')).toBeInTheDocument()
    expect(ask).toHaveBeenCalledWith(
      [
        'Put this file in your account?',
        '',
        "What I'm watching and learning: 2 episodes now, 3 after",
        'The garden shed: new, 2 episodes',
        '',
        '4 pictures go with it. Keep this page open until it says it is done.',
      ].join('\n'),
    )
    expect(await screen.findByText('The garden shed')).toBeInTheDocument()
    expect(fake.account.stories.size).toBe(2)
  })

  it('a group I opened stays the open one when the file brings a new group before it', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const later = { ...shed, card: { ...shed.card!, group: 'Garden', order: 5 } }
    const sooner = { ...shed, id: 'attic', card: { ...shed.card!, name: 'The attic', group: 'House', order: 1 } }
    await ready(fakeStore({ shed: dataOf(later) }, allPictures))
    fireEvent.click(await screen.findByRole('button', { name: 'Garden' }))
    load(fileText([sooner], allPictures))
    expect(await screen.findByRole('button', { name: 'House' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: 'Garden' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('No: nothing changes', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const fake = fakeStore()
    await ready(fake)
    load(fileText([shed], allPictures))
    expect(await screen.findByText('Nothing changed.')).toBeInTheDocument()
    expect(fake.calls.filter((c) => c !== 'all')).toEqual([])
  })

  it('an older file over a newer story: it says so before it asks', async () => {
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await ready(mineFrom(site))
    load(fileText([{ ...site, episodes: site.episodes.slice(0, 2) }], {}))
    await screen.findByText('Nothing changed.')
    expect(ask.mock.calls[0][0]).toContain(
      "What I'm watching and learning: 3 episodes now, only 2 in this file. Is it an older file?",
    )
  })

  it('a file with nothing new asks nothing', async () => {
    const ask = vi.spyOn(window, 'confirm')
    await ready(mineFrom(site, shed))
    load(fileText([site, shed], allPictures))
    expect(await screen.findByText('Everything in this file is already in your account.')).toBeInTheDocument()
    expect(ask).not.toHaveBeenCalled()
  })

  it('a file that is not one, or that has a hole, says so', async () => {
    const ask = vi.spyOn(window, 'confirm')
    await ready(fakeStore())
    load('{}')
    expect(await screen.findByText("That isn't a stories file. Nothing changed.")).toBeInTheDocument()
    load(fileText([shed], { [pictureId(1)]: webp(1) }))
    expect(
      await screen.findByText('2 pictures are not in this file, and not in your account either. Nothing changed.'),
    ).toBeInTheDocument()
    expect(ask).not.toHaveBeenCalled()
  })

  it('the internet stops half way: it says how to go on, and what arrived is there', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const fake = fakeStore()
    fake.state.dropAfter = 3
    await ready(fake)
    load(fileText([shed, site], allPictures))
    expect(
      await screen.findByText(
        'Stopped after 3 of 4 pictures: no internet. Load the same file again, and it goes on from there.',
      ),
    ).toBeInTheDocument()
    Object.assign(fake.state, { offline: false, dropAfter: Infinity })
    load(fileText([shed, site], allPictures))
    expect(await screen.findByText('Done. 2 stories with 5 episodes are in your account.')).toBeInTheDocument()
    expect(await screen.findByText(shedCard.name)).toBeInTheDocument()
  })

  it('a load that stops keeps what was on the page', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const fake = mineFrom(shed)
    fake.account.pictures.delete(pictureId(4))
    await ready(fake)
    fake.state.dropAfter = 0
    load(fileText([site], allPictures))
    await screen.findByText(/^Stopped after 0 of 1 picture: no internet/)
    await act(() => new Promise((r) => setTimeout(r, 20))) // the page has asked the account again by now
    expect(screen.getByText(shedCard.name)).toBeInTheDocument()
    expect(pageText()).not.toContain("I'm offline")
  })

  it('leaving the page does not stop a load: it is still going when I come back, and then my stories are there', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const fake = fakeStore()
    await ready(fake)
    const save = fake.store.savePicture
    let go = () => {}
    const gate = new Promise<void>((r) => (go = r))
    fake.store.savePicture = async (...picture) => gate.then(() => save(...picture))
    load(fileText([shed], allPictures))
    await screen.findByText(/Sending to your account: 0 of 3 pictures/)
    fireEvent.click(link('My lists'))
    fireEvent.click(await screen.findByRole('link', { name: 'Projects' }))
    expect(await screen.findByText(/Sending to your account: 0 of 3 pictures/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Load stories from a file' })).toBeDisabled()
    go()
    expect(await screen.findByText(shedCard.name)).toBeInTheDocument()
    expect(pageText()).not.toContain('Sending')
  })

  it('a file the browser cannot read says so', async () => {
    await ready(fakeStore())
    const file = new File(['x'], 'my-stories.json')
    file.text = () => Promise.reject(new DOMException('gone', 'NotFoundError'))
    fireEvent.change(screen.getByTestId('load-stories'), { target: { files: [file] } })
    expect(await screen.findByText("This file can't be read. Nothing changed.")).toBeInTheDocument()
  })

  it('an account that says no tells me that, not "no internet"', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const fake = fakeStore()
    await ready(fake)
    fake.state.refused = true
    load(fileText([shed], allPictures))
    expect(await screen.findByText('Stopped: your account said no.')).toBeInTheDocument()
  })

  it('any other trouble gives its name, not "no internet"', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const fake = fakeStore()
    await ready(fake)
    fake.store.savePicture = () => Promise.reject(Object.assign(new Error('full'), { code: 'resource-exhausted' }))
    load(fileText([shed], allPictures))
    expect(
      await screen.findByText(
        'Stopped after 0 of 3 pictures: something went wrong (resource-exhausted). Load the same file again later, and it goes on from there.',
      ),
    ).toBeInTheDocument()
  })
})
