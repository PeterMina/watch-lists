import { describe, expect, it } from 'vitest'
import { daysOf, openList } from './today'

const TODAY = '2026-12-26'

describe('the days I did something on each list', () => {
  it('come from the marks, and the workouts have their own dates', () => {
    const days = daysOf(['2026-12-25 conan a1', '2026-12-26 conan b2', '2026-12-26 nah'], ['2026-12-02'], TODAY)
    expect([...days.get('conan-pace')!]).toEqual(['2026-12-25', '2026-12-26'])
    expect([...days.get('elnaharda')!]).toEqual(['2026-12-26'])
    expect([...days.get('kholysthenics')!]).toEqual(['2026-12-02'])
    expect(days.has('marvel-pace')).toBe(false)
  })

  it('leave out a list from a newer version of the page, and a day that is not here yet', () => {
    expect(daysOf(['2026-12-26 zzz a1', '2026-12-27 conan a1'], ['2026-12-28'], TODAY).size).toBe(0)
  })
})

describe('the poster that stands open', () => {
  const list = (id: string, last?: string, done = 0, total = 10) => ({
    id,
    days: new Set(last ? [last] : []),
    done,
    total,
  })

  it('is the list I used last', () => {
    expect(openList([list('a', '2026-12-24', 3), list('b', '2026-12-26', 1), list('c', '2026-12-25', 5)])).toBe('b')
  })

  it('the same day: the first of them', () => {
    expect(openList([list('a'), list('b', '2026-12-25', 1), list('c', '2026-12-25', 5)])).toBe('b')
  })

  it('a finished list waits behind the ones I am still in', () => {
    expect(openList([list('a', '2026-12-26', 10), list('b', '2026-12-24', 1)])).toBe('b')
  })

  it('no days at all: one I started, or else the first', () => {
    expect(openList([list('a'), list('b', undefined, 2)])).toBe('b')
    expect(openList([list('a'), list('b')])).toBe('a')
  })

  it('all of them finished: the last one I finished', () => {
    expect(openList([list('a', '2026-12-24', 10), list('b', '2026-12-26', 10)])).toBe('b')
  })
})
