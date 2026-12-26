// The tall worlds at the top of the home page.

import { act, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { LISTS } from '../lists/registry'
import { sampleSessions } from '../lists/kholysthenics/__tests__/sample'
import { writeStored } from '../shared/storage'
import HomePage from './HomePage'

vi.hoisted(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')))

const renderHome = () =>
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )
const worlds = () => within(screen.getByRole('navigation', { name: 'Go to a list' })).getAllByRole('link')
const world = (path: string) => worlds().find((a) => a.getAttribute('href') === path)!
const line = (path: string) => world(path).querySelector<HTMLElement>('.line')!.style.width

describe('the worlds', () => {
  it('one for every list, in the same order as the menu', () => {
    renderHome()
    expect(worlds().map((a) => a.getAttribute('href'))).toEqual(LISTS.map((l) => l.path))
    expect(worlds().map((a) => a.querySelector('.name')!.textContent)).toEqual(LISTS.map((l) => l.name))
    expect(world('/elnaharda').querySelector('.name')).toHaveAttribute('lang', 'ar')
  })

  it("says what's next and how far I am, and follows my ticks", () => {
    renderHome()
    expect(world('/marvel-pace')).toHaveTextContent('Iron Man (2008)0 of 55 watched')
    expect(line('/marvel-pace')).toBe('0%')
    act(() => writeStored('marvel-pace-v1', { watched: ['iron-man'] }, 'cloud'))
    expect(world('/marvel-pace')).toHaveTextContent('The Incredible Hulk (2008)1 of 55 watched')
    expect(parseFloat(line('/marvel-pace'))).toBeCloseTo(100 / 55)
  })

  it.each([
    ['/conan-pace', 'conan-pace-v1', { watched: { 1: 1 } }, /Episode \d+: .+1 of \d+ episodes watched/],
    ['/one-pace-log', 'onepace-log-v1', {}, /Romance Dawn.*0 of \d+ watched/],
    ['/marvel-pace', 'marvel-pace-v1', { watched: ['iron-man'] }, /The Incredible Hulk \(2008\)1 of 55 watched/],
    ['/english-log', 'english-lessons-v1', {}, /0 of \d+ lessons watched/],
    [
      '/bootdev-log',
      'bootdev-log-v1',
      { watched: ['learn-python-beginners/introduction', 'learn-c/loops'] },
      /Learn Python for Beginners, chapter 2: .+1 of 195 chapters and projects done/,
    ],
    ['/brilliant-log', 'brilliant-log-v1', {}, /0 of \d+ courses finished/],
    ['/deepstash-log', 'deepstash-log-v1', {}, /0 of \d+ books finished/],
    ['/my-courses', 'my-courses-v1', {}, /0 of 2 courses finished/],
    [
      '/kholysthenics',
      'kholysthenics-log-v1',
      { sessions: sampleSessions() },
      /Day 10, Pull: weighted pull ups at \+17\.5 kg2 of 6 sessions done in this block/,
    ],
    ['/elnaharda', 'elnaharda-v1', { watched: ['easter', '4-15'] }, /1 of 365 days watched/],
    [
      '/holy-bible',
      'holy-bible-v1',
      { watched: ['50-1', '37-1'], last: '50' },
      /إنجيل يوحنا، الأصحاح ٢2 of \d+ episodes watched/,
    ],
  ])('%s shows its own list', (path, key, stored, text) => {
    localStorage.setItem(key, JSON.stringify(stored))
    renderHome()
    expect(world(path)).toHaveTextContent(text)
  })

  it('My Courses goes on to the other course when the first one is finished', () => {
    const course = (id: string, n: number) => ({
      parts: [
        { id, title: id, lessons: Array.from({ length: n }, (_, i) => ({ id: `${id}${i}`, title: `${id} ${i}` })) },
      ],
    })
    const lessons = { stage: course('voice', 2), film: course('light', 3) }
    localStorage.setItem('my-courses-v1', JSON.stringify({ lessons, watched: ['voice0', 'voice1'] }))
    renderHome()
    expect(world('/my-courses')).toHaveTextContent('light 02 of 5 lessons done')
    expect(within(world('/my-courses')).getByText('light 0')).toHaveAttribute('lang', 'ar')
  })

  it('reads the Arabic lines as Arabic, and only those', () => {
    renderHome()
    const next = (path: string) => world(path).querySelector('.peek b')
    expect(next('/elnaharda')).toHaveAttribute('lang', 'ar')
    expect(next('/holy-bible')).toHaveAttribute('lang', 'ar')
    expect(next('/marvel-pace')).not.toHaveAttribute('lang')
  })

  it('My Courses counts both courses together', () => {
    const part = (id: string) => ({ id, title: id, lessons: [{ id: `${id}1`, title: `Lesson ${id}` }] })
    const lessons = { stage: { parts: ['a', 'b', 'c'].map(part) }, film: { parts: [part('d')] } }
    localStorage.setItem('my-courses-v1', JSON.stringify({ lessons, watched: ['a1', 'd1'] }))
    renderHome()
    expect(world('/my-courses')).toHaveTextContent('Lesson b2 of 4 lessons done')
    expect(line('/my-courses')).toBe('50%')
  })

  it('My Courses has no lessons yet: two courses, none finished', () => {
    renderHome()
    expect(world('/my-courses')).toHaveTextContent('0 of 2 courses finished')
    expect(line('/my-courses')).toBe('0%')
  })

  it('Kholysthenics has no workouts yet: no numbers and no line', () => {
    renderHome()
    expect(world('/kholysthenics').querySelector('.peek')).toHaveTextContent(/^My weighted calisthenics log$/)
    expect(world('/kholysthenics').querySelector('.line')).toBeNull()
  })

  it('draws the owl and the stage twice on this page, each with ids of its own', () => {
    renderHome()
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
    expect(document.querySelectorAll('.mentor')).toHaveLength(2)
    expect(ids).toEqual([...new Set(ids)])
  })
})
