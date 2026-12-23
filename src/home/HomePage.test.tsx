import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import HomePage from './HomePage'

const renderHome = () =>
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )

describe('the home page', () => {
  it('shows an empty card before anything is ticked', () => {
    renderHome()
    expect(screen.getByRole('link', { name: 'Open One Pace Log' })).toHaveAttribute('href', '/one-pace-log')
    expect(screen.getByText('Nothing ticked yet.')).toBeInTheDocument()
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

  it('keeps a spot for the lists that are coming', () => {
    renderHome()
    expect(screen.getByRole('heading', { name: 'Conan Pace' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Marvel Pace' })).toBeInTheDocument()
  })
})
