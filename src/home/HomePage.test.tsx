import { act, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { writeStored } from '../shared/storage'
import { deepstashList } from '../lists/deepstash/state'
import { englishList } from '../lists/english/state'
import { appSessions, SYNCED_AT } from '../lists/kholysthenics/__tests__/sample'
import { fromApp } from '../lists/kholysthenics/model'
import HomePage from './HomePage'

// Marvel Pace hides titles that aren't out yet, so fix today's date before the list is built.
vi.hoisted(() => vi.setSystemTime(new Date('2026-12-23T12:00:00')))

const renderHome = () =>
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )

/** The cards. The worlds above them say what's next too. */
const cards = () => within(screen.getByRole('main'))

describe('the home page', () => {
  it('shows empty cards before anything is ticked', () => {
    renderHome()
    expect(screen.getByRole('link', { name: 'Open Conan Pace' })).toHaveAttribute('href', '/conan-pace')
    expect(screen.getByRole('link', { name: 'Open One Pace Log' })).toHaveAttribute('href', '/one-pace-log')
    expect(screen.getByRole('link', { name: 'Open Marvel Pace' })).toHaveAttribute('href', '/marvel-pace')
    expect(cards().getAllByText('Nothing ticked yet.')).toHaveLength(7)
  })

  it('updates a card when ticks arrive from the account', () => {
    renderHome()
    act(() => writeStored('marvel-pace-v1', { watched: ['iron-man'] }, 'cloud'))
    expect(cards().getByText('1 of 55 watched')).toBeInTheDocument()
  })

  it("shows what's next in Conan Pace and how many episodes are done", () => {
    localStorage.setItem('conan-pace-v1', JSON.stringify({ watched: { 1: true, 2: true, 4: true, 5: true } }))
    renderHome()
    expect(cards().getByText('Episode 7: Once-A-Month Present Threat Case')).toBeInTheDocument()
    expect(cards().getByText('4 of 348 episodes watched')).toBeInTheDocument()
  })

  it("shows what's next in One Pace and how far you are", () => {
    const six = [
      'romance-dawn-01',
      'romance-dawn-02',
      'romance-dawn-03',
      'romance-dawn-04',
      'orange-town-01',
      'orange-town-02',
    ]
    localStorage.setItem('onepace-log-v1', JSON.stringify({ watched: six }))
    renderHome()
    expect(cards().getByText('Orange Town, part 3: Pirate Buggy "the Clown"')).toBeInTheDocument()
    expect(cards().getByText('6 of 576 watched')).toBeInTheDocument()
  })

  it("shows what's next in Marvel Pace and how many titles are done", () => {
    localStorage.setItem('marvel-pace-v1', JSON.stringify({ watched: ['iron-man', 'the-incredible-hulk'] }))
    renderHome()
    expect(cards().getByText('Iron Man 2 (2010)')).toBeInTheDocument()
    expect(cards().getByText('2 of 55 watched')).toBeInTheDocument()
  })

  it("shows what's next in the English Log", () => {
    const panda = englishList.groups.find((g) => g.name === 'Kung Fu Panda')!.lessons.map((l) => l.id)
    localStorage.setItem('english-lessons-v1', JSON.stringify({ watched: panda.slice(0, 2), last: panda[1] }))
    renderHome()
    expect(cards().getByText('Kung Fu Panda, Po Meets Shifu')).toBeInTheDocument()
    expect(cards().getByText('2 of 444 lessons watched')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open English Log' })).toHaveAttribute('href', '/english-log')
  })

  it("puts the English Log's name on its cinema sign, still as the card's title", () => {
    renderHome()
    const title = screen.getByRole('heading', { name: 'English Log' })
    expect(title.parentElement).toHaveClass('sign')
    expect(title.closest('article')).toHaveClass('english')
  })

  it('has my watch lists, my learning lists, my training and my faith, each card with its own link', () => {
    renderHome()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("What I'm watching and learning")
    const groups = screen.getAllByRole('heading', { level: 2 })
    expect(groups.map((h) => h.textContent)).toEqual(['Watching', 'Learning', 'Training', 'Faith'])
    for (const [name, path] of [
      ['Boot.dev Log', '/bootdev-log'],
      ['النهاردة', '/elnaharda'],
      ['Brilliant Log', '/brilliant-log'],
      ['Deepstash Log', '/deepstash-log'],
      ['My Courses', '/my-courses'],
      ['Kholysthenics', '/kholysthenics'],
    ])
      expect(screen.getByRole('link', { name: `Open ${name}` })).toHaveAttribute('href', path)
  })

  it('puts the days I watched in the wood on the النهاردة card', () => {
    localStorage.setItem('elnaharda-v1', JSON.stringify({ watched: ['4-1', '4-14', '1-1'] }))
    renderHome()
    const card = screen.getByRole('heading', { name: 'النهاردة' }).closest('article')!
    expect(card.querySelectorAll('.day.in')).toHaveLength(2)
  })

  it("shows what's next in the Boot.dev Log", () => {
    localStorage.setItem('bootdev-log-v1', JSON.stringify({ watched: ['learn-python-beginners/introduction'] }))
    renderHome()
    expect(cards().getByText('Learn Python for Beginners, chapter 2: Variables')).toBeInTheDocument()
    expect(cards().getByText('1 of 195 chapters and projects done')).toBeInTheDocument()
  })

  it("shows what's next in the Brilliant Log", () => {
    localStorage.setItem('brilliant-log-v1', JSON.stringify({ watched: ['thinking-in-python'], last: 'python' }))
    renderHome()
    expect(cards().getByText('Python, Functions in Python')).toBeInTheDocument()
    expect(cards().getByText('1 of 68 courses finished')).toBeInTheDocument()
  })

  it('shows the path as pads on the Brilliant card, with the cube on the next course', () => {
    localStorage.setItem('brilliant-log-v1', JSON.stringify({ watched: ['thinking-in-python'], last: 'python' }))
    renderHome()
    const card = screen.getByRole('heading', { name: 'Brilliant Log' }).closest('article')!
    const pads = [...card.querySelectorAll('.pads > span')]
    expect(card).toHaveClass('programming')
    expect(pads).toHaveLength(6)
    expect(pads.map((p) => p.querySelector('.pad')!.innerHTML.includes('var(--t2)'))).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
    ])
    expect(pads.map((p) => !!p.querySelector('.guide'))).toEqual([false, true, false, false, false, false])
  })

  it('has the owl and one gem on the Boot.dev card, and the gem fills', () => {
    localStorage.setItem('bootdev-log-v1', JSON.stringify({ watched: ['learn-git/setup'] }))
    renderHome()
    const card = screen.getByRole('heading', { name: 'Boot.dev Log' }).closest('article')!
    expect(card.querySelectorAll('.mentor')).toHaveLength(1)
    expect(card.querySelectorAll('.beam .gem')).toHaveLength(1)
    expect(card.querySelector('.beam .gem clipPath')).not.toBeNull()
  })

  it("shows the book I'm reading, before any is finished", () => {
    const { id } = deepstashList.books.find((b) => b.name === 'Deep Work')!
    localStorage.setItem('deepstash-log-v1', JSON.stringify({ reading: [id], last: id }))
    renderHome()
    expect(cards().getByText('Reading now')).toBeInTheDocument()
    expect(cards().getByText('Deep Work')).toBeInTheDocument()
    expect(cards().getByText('0 of 31 books finished')).toBeInTheDocument()
  })

  it('does not say all done after one finished movie in the English Log', () => {
    const only = englishList.groups.find((g) => g.lessons.length === 1)!.lessons[0].id
    localStorage.setItem('english-lessons-v1', JSON.stringify({ watched: [only], last: only }))
    renderHome()
    expect(cards().getByText('Pick a movie or series')).toBeInTheDocument()
    expect(cards().queryByText('All done')).toBeNull()
  })

  it('lights the lamps on the My Courses card, and says the next lesson of each course', () => {
    const part = (id: string) => ({ id, title: id, lessons: [{ id: `${id}1`, title: `Lesson ${id}` }] })
    const lessons = { stage: { parts: ['a', 'b', 'c'].map(part) }, film: { parts: [part('d')] } }
    localStorage.setItem('my-courses-v1', JSON.stringify({ lessons, watched: ['a1', 'd1'] }))
    renderHome()
    const card = screen.getByRole('heading', { name: 'My Courses' }).closest('article')!
    const lit = [...card.querySelectorAll('.rig ellipse')].map((l) => l.getAttribute('fill'))
    expect(lit).toHaveLength(3)
    expect(new Set(lit).size).toBe(3)
    expect(card.querySelectorAll('.beams polygon')).toHaveLength(2)
    expect(card).toHaveTextContent('Next upLesson b1 of 3 lessons done')
    expect(card).toHaveTextContent('All done1 of 1 lessons done')
  })

  describe('the Kholysthenics card', () => {
    const card = () => screen.getByRole('heading', { name: 'Kholysthenics' }).closest('article')!
    const keep = (app: unknown[]) =>
      localStorage.setItem('kholysthenics-v1', JSON.stringify({ at: SYNCED_AT, sessions: fromApp(app) }))

    it("shows what's next, and a mark for every session of the block", () => {
      keep(appSessions())
      renderHome()
      expect(card()).toHaveTextContent('Next upDay 10, Pull: weighted pull ups at +17.5 kg')
      expect(card()).toHaveTextContent('2 of 6 sessions done in this block, 8 since October')
      expect([...card().querySelectorAll('.meter i')].map((i) => i.className)).toEqual([
        'done',
        'skipped',
        'done',
        'next',
        'planned',
        'planned',
      ])
    })

    it('a finished block', () => {
      keep(appSessions().map((s) => (s.block === '7-12' ? { ...s, status: 'done', loggedAt: '2026-12-23' } : s)))
      renderHome()
      expect(card()).toHaveTextContent('Block done')
      expect(card()).toHaveTextContent('6 of 6 sessions done in this block, 12 since October')
    })

    it('no workouts here yet: only what it is', () => {
      renderHome()
      expect(card()).toHaveTextContent('My weighted calisthenics log.')
      expect(card().querySelector('.meter')).toBeNull()
      expect(card()).not.toHaveTextContent('Next up')
    })
  })
})
