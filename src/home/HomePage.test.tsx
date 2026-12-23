import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { writeStored } from '../shared/storage'
import HomePage from './HomePage'

// Marvel Pace hides titles that aren't out yet, so fix today's date before the list is built.
vi.hoisted(() => vi.setSystemTime(new Date('2026-12-23T12:00:00')))

const renderHome = () =>
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )

describe('the home page', () => {
  it('shows empty cards before anything is ticked', () => {
    renderHome()
    expect(screen.getByRole('link', { name: 'Open Conan Pace' })).toHaveAttribute('href', '/conan-pace')
    expect(screen.getByRole('link', { name: 'Open One Pace Log' })).toHaveAttribute('href', '/one-pace-log')
    expect(screen.getByRole('link', { name: 'Open Marvel Pace' })).toHaveAttribute('href', '/marvel-pace')
    expect(screen.getAllByText('Nothing ticked yet.')).toHaveLength(3)
  })

  it('updates a card when ticks arrive from the account', () => {
    renderHome()
    act(() => writeStored('marvel-pace-v1', { watched: ['iron-man'] }, 'cloud'))
    expect(screen.getByText('1 of 55 watched')).toBeInTheDocument()
  })

  it("shows what's next in Conan Pace and how many episodes are done", () => {
    localStorage.setItem('conan-pace-v1', JSON.stringify({ watched: { 1: true, 2: true, 4: true, 5: true } }))
    renderHome()
    expect(screen.getByText('Episode 7: Once-A-Month Present Threat Case')).toBeInTheDocument()
    expect(screen.getByText('4 of 348 episodes watched')).toBeInTheDocument()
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
    expect(screen.getByText('Orange Town, part 3: Pirate Buggy "the Clown"')).toBeInTheDocument()
    expect(screen.getByText('6 of 576 watched')).toBeInTheDocument()
  })

  it("shows what's next in Marvel Pace and how many titles are done", () => {
    localStorage.setItem('marvel-pace-v1', JSON.stringify({ watched: ['iron-man', 'the-incredible-hulk'] }))
    renderHome()
    expect(screen.getByText('Iron Man 2 (2010)')).toBeInTheDocument()
    expect(screen.getByText('2 of 55 watched')).toBeInTheDocument()
  })

  it("shows what's next in the English Log, or that nothing is added yet", () => {
    const { unmount } = renderHome()
    expect(screen.getByText('Nothing added yet.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open English Log' })).toHaveAttribute('href', '/english-log')
    unmount()
    const friends = { id: 'f', kind: 'series', name: 'Friends', seasons: [3, 2], watched: ['1-1'], ticked: 1 }
    localStorage.setItem('english-log-v1', JSON.stringify({ entries: [friends] }))
    renderHome()
    expect(screen.getByText('Friends, season 1, episode 2')).toBeInTheDocument()
    expect(screen.getByText('1 of 5 watched')).toBeInTheDocument()
  })
})
