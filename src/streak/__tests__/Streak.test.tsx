import { act, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import HomePage from '../../home/HomePage'
import { appSessions } from '../../lists/kholysthenics/__tests__/sample'
import { fromApp } from '../../lists/kholysthenics/model'
import { writeStored } from '../../shared/storage'
import type { SyncEngine } from '../../sync/engine'
import { SyncProvider } from '../../sync/SyncProvider'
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

describe('the days I trained', () => {
  // made up: trained on 20 and 23 December
  const workouts = { at: '', sessions: fromApp(appSessions()) }
  const train = () => localStorage.setItem('kholysthenics-v1', JSON.stringify(workouts))

  it('count like a tick, on the day of the workout', () => {
    keep({ days: ['2026-12-21 boot', '2026-12-22 boot', '2026-12-24 boot'] })
    train()
    render(<Streak />)
    expect(text()).toContain('4 days in a row')
    expect(screen.getByText('Wednesday 23 December: Kholysthenics')).toBeInTheDocument()
  })

  it('from the day the streak began: older workouts make no streak of their own', () => {
    keep({ days: ['2026-12-21 boot'] })
    train()
    render(<Streak />)
    expect(screen.getByText('Sunday 20 December: nothing').closest('g')).toHaveClass('early')
  })

  it('with nothing ticked yet, only today counts', () => {
    train()
    render(<Streak />)
    expect(text()).toContain('0 days in a row')
  })

  it('follow the app while the page is open, and are never written into the streak', () => {
    keep({ days: ['2026-12-22 boot'] })
    render(<Streak />)
    expect(text()).toContain('0 days in a row')
    act(() => writeStored('kholysthenics-v1', workouts))
    expect(text()).toContain('2 days in a row')
    expect(localStorage.getItem('streak-v1')).toBe(JSON.stringify({ days: ['2026-12-22 boot'] }))
  })

  it('nobody else sees them', () => {
    keep({ days: ['2026-12-22 boot'] })
    train()
    const visitor = { view: () => VISITOR, subscribe: () => () => {}, start: async () => {} } as unknown as SyncEngine
    render(
      <SyncProvider engine={visitor}>
        <Streak />
      </SyncProvider>,
    )
    expect(screen.getByText('Wednesday 23 December: nothing')).toBeInTheDocument()
  })
})
const VISITOR = { status: 'off', user: null, message: '' }

it('stands on the home page', () => {
  keep(run(TODAY, 7))
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )
  expect(text()).toContain('7 days in a row')
})
