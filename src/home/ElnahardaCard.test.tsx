import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ElnahardaCard } from './ElnahardaCard'

const draw = (when: string, ...watched: string[]) => {
  vi.setSystemTime(new Date(when))
  render(
    <MemoryRouter>
      <ElnahardaCard watched={new Set(watched)} />
    </MemoryRouter>,
  )
}
afterEach(() => vi.useRealTimers())

describe('the النهاردة card', () => {
  it("shows today's date, today's story and this month in the wood", () => {
    draw('2026-12-24T12:00:00', '4-14', '4-15', '3-1')
    expect(screen.getByText('Today, two episodes: 12 and 19 minutes')).toBeInTheDocument()
    expect(screen.getByText('نياحة القديس غريغوريوس الأرمني')).toBeInTheDocument()
    expect(screen.getByText('الخميس، ٢٤ ديسمبر')).toBeInTheDocument()
    expect(document.querySelector('.arch p')).toHaveTextContent('١٥ كيهك')
    expect(document.querySelectorAll('.day')).toHaveLength(30)
    expect(document.querySelectorAll('.day.in')).toHaveLength(2)
    expect([...document.querySelectorAll('.day')].findIndex((d) => d.matches('.today'))).toBe(14)
    expect(screen.getByRole('link', { name: 'Open النهاردة' })).toHaveAttribute('href', '/elnaharda')
  })

  it('counts the minutes of one episode on a plain day', () => {
    draw('2026-12-25T12:00:00')
    expect(screen.getByText('Today, 14 minutes')).toBeInTheDocument()
  })

  it('leaves the names out when the video has none', () => {
    draw('2027-03-22T12:00:00')
    expect(screen.getByText(/^Today, \d+ minutes$/).parentElement!.children).toHaveLength(1)
  })

  it('is fine on the one day without a story', () => {
    draw('2027-09-11T12:00:00')
    expect(screen.getByText('No story today')).toBeInTheDocument()
    expect(document.querySelectorAll('.day.today')).toHaveLength(0)
  })
})
