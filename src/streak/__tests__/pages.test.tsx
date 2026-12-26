// On the real pages: a click on a tick puts today down, and loading a file does not.

import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentType } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App'
import Bible from '../../lists/bible/Bible'
import BootdevLog from '../../lists/bootdev/BootdevLog'
import BrilliantLog from '../../lists/brilliant/BrilliantLog'
import ConanPace from '../../lists/conan/ConanPace'
import MyCourses from '../../lists/courses/MyCourses'
import DeepstashLog from '../../lists/deepstash/DeepstashLog'
import Elnaharda from '../../lists/elnaharda/Elnaharda'
import EnglishLog from '../../lists/english/EnglishLog'
import MarvelPace from '../../lists/marvel/MarvelPace'
import OnePaceLog from '../../lists/one-pace/OnePaceLog'
import { readStored, writeStored } from '../../shared/storage'
import type { ListKey } from '../../sync/lists'
import { recordDays } from '../record'

vi.hoisted(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')))

/** Made-up lessons: the real ones are private. */
const LESSONS = {
  stage: { parts: [{ id: 'start', title: 'Start', lessons: [{ id: 'hi', title: 'Hello' }] }] },
}
type Page = [
  name: string,
  key: ListKey,
  page: ComponentType,
  file: { watched: (string | number)[]; [more: string]: unknown },
]
const pages: Page[] = [
  ['Conan Pace', 'conan-pace-v1', ConanPace, { watched: [1, 2] }],
  ['One Pace Log', 'onepace-log-v1', OnePaceLog, { watched: ['romance-dawn-01'] }],
  ['Marvel Pace', 'marvel-pace-v1', MarvelPace, { watched: ['iron-man'] }],
  ['English Log', 'english-lessons-v1', EnglishLog, { watched: ['oqrPZN-edPU'] }],
  ['Boot.dev Log', 'bootdev-log-v1', BootdevLog, { watched: ['learn-git/setup'] }],
  ['Brilliant Log', 'brilliant-log-v1', BrilliantLog, { watched: ['thinking-in-python'] }],
  ['Deepstash Log', 'deepstash-log-v1', DeepstashLog, { watched: ['291597'], finished: ['291597'] }],
  ['My Courses', 'my-courses-v1', MyCourses, { watched: ['hi'], lessons: LESSONS }],
  ['النهاردة', 'elnaharda-v1', Elnaharda, { watched: ['4-15'] }],
  ['الكتاب المقدس', 'holy-bible-v1', Bible, { watched: ['50-3'], last: '50' }],
]

/** The day and the list of each mark, once */
const days = () => {
  const marks = (readStored('streak-v1') as { days: string[] } | null)?.days ?? []
  return [...new Set(marks.map((m) => m.split(' ').slice(0, 2).join(' ')))]
}
let stop = () => {}
beforeEach(() => {
  localStorage.clear()
  stop = recordDays()
})
afterEach(() => {
  stop()
  vi.restoreAllMocks()
})
const draw = (Page: ComponentType) =>
  render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>,
  )

describe.each(pages)('%s', (_name, key, Page, file) => {
  it('loading a file saves the ticks, and today is not put down', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { container } = draw(Page)
    const data = new File([JSON.stringify(file)], 'ticks.json', { type: 'application/json' })
    await act(async () => {
      fireEvent.change(container.querySelector('input[type=file]')!, { target: { files: [data] } })
      await new Promise((r) => setTimeout(r, 20))
    })
    expect(JSON.stringify(readStored(key)), 'the file was loaded').toContain(`"${file.watched[0]}"`)
    expect(days()).toEqual([])
  })
})

describe('a real click', () => {
  it('Boot.dev: ticking puts today down, and unticking takes it back', () => {
    draw(BootdevLog)
    const box = () => screen.getAllByRole('checkbox', { name: /Introduction/ })[0]
    fireEvent.click(box())
    expect(days()).toEqual(['2026-12-24 boot'])
    fireEvent.click(box())
    expect(days()).toEqual([])
  })

  it('works on the whole site: the app itself listens', () => {
    stop()
    render(<App />)
    act(() => writeStored('marvel-pace-v1', { watched: ['iron-man'] }))
    expect(days()).toEqual(['2026-12-24 marvel'])
  })
})
