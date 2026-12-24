import { act, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import HomePage from '../../home/HomePage'
import { writeStored } from '../../shared/storage'
import { dayBefore } from '../model'
import { Streak } from '../Streak'

const TODAY = '2026-12-24'
const run = (last: string, n: number, list = 'boot') => {
  const days: string[] = []
  for (let day = last; days.length < n; day = dayBefore(day)) days.push(`${day} ${list}`)
  return { days }
}
const keep = (value: object) => localStorage.setItem('streak-v1', JSON.stringify(value))
const text = () => screen.getByRole('region', { name: 'Streak' }).textContent

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`))
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('what it says', () => {
  it('nothing yet: how to start', () => {
    render(<Streak />)
    expect(text()).toContain('0 days in a row')
    expect(text()).toContain("Tick one thing today and it's 1.")
    expect(text()).not.toContain('Longest')
  })

  it('today still open: what today makes it', () => {
    keep(run('2026-12-23', 12))
    render(<Streak />)
    expect(text()).toContain('12 days in a row')
    expect(text()).toContain("Tick one thing today and it's 13. Longest so far: 12.")
  })

  it('today done', () => {
    keep(run(TODAY, 13))
    render(<Streak />)
    expect(text()).toContain('13 days in a row')
    expect(text()).toContain('Today counts. Longest so far: 13.')
    expect(text()).not.toContain('Tick one thing')
  })

  it('the first day', () => {
    keep(run(TODAY, 1))
    render(<Streak />)
    expect(text()).toContain('1 day in a row')
    expect(text()).toContain("Today counts. Tick one thing tomorrow and it's 2.")
    expect(text()).not.toContain('Longest')
  })

  it('over: the longest one stays', () => {
    keep(run('2026-12-20', 12))
    render(<Streak />)
    expect(text()).toContain('0 days in a row')
    expect(text()).toContain("Tick one thing today and it's 1. Longest so far: 12.")
  })
})

describe('the strip', () => {
  const day = (name: RegExp) => screen.getByText(name).closest('g')!

  it('says what each day was', () => {
    keep({ days: ['2026-12-21 nah', '2026-12-21 boot', '2026-12-23 chess'] })
    render(<Streak />)
    const strip = screen.getByRole('list', { name: 'The last 14 days' })
    expect(within(strip).getAllByRole('listitem')).toHaveLength(14)
    expect(within(strip).getAllByRole('listitem')[13]).toHaveAccessibleName('Today: nothing yet')
    expect(screen.getByText('Monday 21 December: Boot.dev Log and النهاردة')).toBeInTheDocument()
    expect(screen.getByText('Tuesday 22 December: nothing')).toBeInTheDocument()
    expect(screen.getByText('Wednesday 23 December: another list')).toBeInTheDocument()
    expect(screen.getByText('Today: nothing yet')).toBeInTheDocument()
    expect(day(/Monday 21/).querySelectorAll('polygon')).toHaveLength(2)
  })

  it('a missed day looks different from the days before the first tick', () => {
    keep({ days: ['2026-12-21 boot', '2026-12-23 boot'] })
    render(<Streak />)
    expect(day(/Tuesday 22/)).toHaveClass('missed')
    expect(day(/Sunday 20/)).toHaveClass('early')
    expect(day(/^Today/)).toHaveClass('open')
    // also without seeing colours: a missed day is low, a day with a tick is high
    const top = (name: RegExp) => Number(day(name).querySelector('polygon')!.getAttribute('points')!.split(/[ ,]/)[1])
    expect(top(/Monday 21/)).toBe(0)
    expect(top(/Tuesday 22/)).toBeGreaterThan(60)
  })
})

describe('it keeps up', () => {
  it('with my other device', () => {
    render(<Streak />)
    act(() => writeStored('streak-v1', run(TODAY, 3), 'cloud'))
    expect(text()).toContain('3 days in a row')
  })

  it('with midnight, on a page left open', () => {
    keep(run(TODAY, 3))
    render(<Streak />)
    expect(text()).toContain('Today counts.')
    act(() => {
      vi.setSystemTime(new Date('2026-12-25T00:00:10'))
      vi.advanceTimersByTime(30_000)
    })
    expect(text()).toContain("Tick one thing today and it's 4.")
    act(() => {
      vi.setSystemTime(new Date('2026-12-26T00:00:10'))
      vi.advanceTimersByTime(30_000)
    })
    expect(text()).toContain('0 days in a row')
  })
})

it('stands on the home page', () => {
  keep(run(TODAY, 7))
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )
  expect(text()).toContain('7 days in a row')
})
