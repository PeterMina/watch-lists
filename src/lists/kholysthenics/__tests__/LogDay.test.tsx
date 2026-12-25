// Logging a day on the page itself, with made-up workouts.

import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SyncEngine, SyncView } from '../../../sync/engine'
import { SyncProvider } from '../../../sync/SyncProvider'
import { DRAFT_KEY } from '../draft'
import Kholysthenics from '../Kholysthenics'
import LogDay from '../LogDay'
import { readTraining } from '../state'
import type { TrainingSession } from '../training'
import { keepLog } from './sample'
import { session, sets, training } from './training-sample'

const me = { uid: 'peter', name: 'Peter Mina' }
const engineWith = (view: Partial<SyncView>) => {
  const v: SyncView = { status: 'off', user: null, message: '', ...view }
  return { view: () => v, subscribe: () => () => {}, start: async () => {} } as unknown as SyncEngine
}
const draw = (engine: SyncEngine | null = null, path = '/kholysthenics/log') =>
  render(
    <SyncProvider engine={engine}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/kholysthenics" element={<Kholysthenics />} />
          <Route path="/kholysthenics/log" element={<LogDay />} />
        </Routes>
      </MemoryRouter>
    </SyncProvider>,
  )

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const tap = (...names: (string | RegExp)[]) => names.forEach((name) => fireEvent.click(button(name)))
const title = () => screen.getByRole('heading', { level: 1 })
const stored = (n: number) => session(readTraining().sessions, n)
const verdict = () => document.querySelector('.verdict')
const restBar = () => document.querySelector('.rest')
const pistol = () => {
  // day 10 again, with my own weight only
  const sessions = training()
  session(sessions, 10).lifts[0] = { ...session(sessions, 12).lifts[0], repMin: 4, repMax: 6 }
  return sessions
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-24T12:00:00'))
  vi.stubGlobal('scrollTo', () => {})
  keepLog(training())
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('who can log', () => {
  it.each<[string, Partial<SyncView>]>([
    ['signed out', {}],
    ['signing in', { status: 'starting' }],
    ['somebody else', { status: 'not-owner' }],
    ['not set up', { status: 'setup', user: me }],
  ])('%s: nobody, and there is no number to see', (_who, view) => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ id: 'block-10', sets: {}, notes: 'made up' }))
    const { container } = draw(engineWith(view))
    expect(container).toHaveTextContent('Only I can log here')
    expect(container.innerHTML).not.toMatch(/Day \d|pull up|\d kg|made up|Sample/i)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(screen.getByRole('link', { name: 'See Kholysthenics' })).toHaveAttribute('href', '/kholysthenics')
  })

  it.each<SyncView['status']>(['starting', 'saving', 'saved', 'offline', 'error'])('me, while it says %s', (status) => {
    draw(engineWith({ status, user: me }))
    expect(title()).toHaveTextContent('Day 10 Pull')
  })

  it('me, with nothing left to log', () => {
    keepLog(training().slice(0, 9))
    draw()
    expect(document.body).toHaveTextContent('There is no session to log')
  })
})

describe('getting there', () => {
  it('the page has a button for the next day, and says when I have begun', () => {
    draw(null, '/kholysthenics')
    fireEvent.click(screen.getByRole('link', { name: 'Start day 10' }))
    expect(title()).toHaveTextContent('Day 10 Pull')
    expect(document.body).toHaveTextContent('Today, Thursday 24 December')
    tap(/^Sample hold, tuck, 0 of 4 done/)
    fireEvent.click(screen.getByRole('link', { name: 'My page' }))
    expect(screen.getByRole('link', { name: 'Go on with day 10' })).toBeInTheDocument()
  })
})

describe('the lift', () => {
  it('says what to do, and what I did last time', () => {
    draw()
    expect(document.body).toHaveTextContent('3 sets of 4 to 6. Last time 6, 5, 4 at +12.5 kg. My best is +32.5 kg.')
    expect(verdict()).toHaveTextContent('Get 6 on all three and the next time is +22.5 kg.')
  })

  it('shows the hint I gave a lift', () => {
    const sessions = training()
    session(sessions, 10).lifts[0].cue = 'Sample hint: chest to the bar.'
    keepLog(sessions)
    draw()
    expect(screen.getByRole('region', { name: 'Weighted pull ups' })).toHaveTextContent(
      'Sample hint: chest to the bar.',
    )
  })

  it('one tap for each set, and it says what I earned', () => {
    draw()
    tap('Set 1: 5')
    expect(verdict()).toHaveTextContent('Keep every set at 4 or more.Next time I go for 6 on all three again.')
    tap('Set 1: 6', 'Set 2: 6')
    expect(button('Set 1: 6')).toHaveAttribute('aria-pressed', 'true')
    expect(verdict()).toHaveTextContent('Get 6 on all three and the next time is +22.5 kg.')
    tap('Set 3: 6')
    expect(verdict()).toHaveTextContent('6 on all three. Next time: +22.5 kg.')
    tap('Set 3: 5')
    expect(button('Set 3: 6')).toHaveAttribute('aria-pressed', 'false')
    expect(verdict()).toHaveTextContent('Good. Stay at +17.5 kg.')
  })

  it('less and more go on counting', () => {
    draw()
    tap('Set 1: less than 4')
    tap('Set 1: 3, tap for one less')
    expect(button('Set 1: 2, tap for one less')).toHaveTextContent('2')
    tap('Set 1: more than 6', 'Set 1: 7, tap for one more')
    expect(button('Set 1: 8, tap for one more')).toHaveAttribute('aria-pressed', 'true')
    for (let i = 0; i < 6; i++) tap(/^Set 1: (less|\d, tap for one less)/)
    expect(button('Set 1: 0, tap for one less')).toBeInTheDocument()
  })

  it('the plates follow the weight, and each set keeps the weight it was done with', () => {
    draw()
    const chain = () => screen.getAllByRole('img', { name: /on a chain/ })[0].getAttribute('aria-label')
    expect(chain()).toBe('17.5 kg of plates on a chain')
    tap('Set 1: 6', 'More weight for weighted pull ups', 'Set 2: 6')
    expect(chain()).toBe('20 kg of plates on a chain')
    tap('Less weight for weighted pull ups', 'Less weight for weighted pull ups', 'Set 3: 6')
    expect([...document.querySelectorAll('.who small')].map((x) => x.textContent)).toEqual([
      '+17.5 kg',
      '+20 kg',
      '+15 kg',
    ])
    // the lightest one counts
    expect(verdict()).toHaveTextContent('Next time: +20 kg.')
    for (let i = 0; i < 9; i++) tap('Less weight for weighted pull ups')
    expect(button('Less weight for weighted pull ups')).toBeDisabled()
  })

  it('stops at the top weight of a lift', () => {
    const sessions = training()
    session(sessions, 10).lifts[0].maxLoad = 20
    keepLog(sessions)
    draw()
    tap('More weight for weighted pull ups')
    expect(button('More weight for weighted pull ups')).toBeDisabled()
    tap('Set 1: 6', 'Set 2: 6', 'Set 3: 6')
    expect(verdict()).toHaveTextContent('6 on all three, at the top weight.')
  })

  it.each<[string, (s: TrainingSession[]) => void, string]>([
    ['one miss', () => {}, 'Under 4 on a set. Stay at +17.5 kg.If it happens again next time, it goes one step down.'],
    [
      'two in a row',
      (s) => void (session(s, 7).log.lifts!.pullup = sets(12.5, 5, 4, 3)),
      'Under 4 two times in a row. Next time: +15 kg.',
    ],
    [
      'a lift that never gets more weight',
      (s) => void (session(s, 10).lifts[0].progress = 'reps'),
      'Under 4 on a set. Stay at +17.5 kg.Same weight next time.',
    ],
  ])('a set under the range: %s', (_name, set, words) => {
    const sessions = training()
    set(sessions)
    keepLog(sessions)
    draw()
    tap('Set 1: 5', 'Set 2: 4', 'Set 3: less than 4')
    expect(verdict()).toHaveTextContent(words)
  })

  it('my own weight: no kilos and no plates', () => {
    keepLog(pistol())
    draw()
    const lift = within(screen.getByRole('region', { name: 'Pistol squat' }))
    expect(lift.queryByRole('button', { name: /weight/ })).toBeNull()
    ;[1, 2, 3].forEach((n) => tap(`Set ${n}: 6`))
    expect(verdict()).toHaveTextContent('6 on all three.')
    expect(document.querySelector('.lift')).not.toHaveTextContent('kg')
    tap('Log day 10')
    expect(document.body).toHaveTextContent('Pistol squat 6, 6, 6.')
    expect(document.querySelector('.logged .res')).not.toHaveTextContent('kg')
  })
})

describe('the chalk', () => {
  it('a mark for every set, never more than there are, and one can go', () => {
    draw()
    const strokes = (kind: string) => button(/^Sample rows/).querySelectorAll(kind).length
    expect(strokes('.ghost')).toBe(2)
    tap('Sample rows 11 reps, 0 of 2 done. Add one', 'Sample rows 11 reps, 1 of 2 done. Add one')
    expect([strokes('.ghost'), strokes('path')]).toEqual([0, 2])
    tap('Sample rows 11 reps, 2 of 2 done')
    tap('Take one mark off Sample rows 11 reps')
    expect(button('Sample rows 11 reps, 1 of 2 done. Add one')).toBeInTheDocument()
  })
})

describe('my rest', () => {
  it('counts from the last set, and says what is next', () => {
    draw()
    expect(restBar()).not.toHaveClass('on')
    tap('Set 1: 6')
    expect(restBar()).toHaveTextContent('0:00Rest. Next up:Pull ups, set 2 at +17.5 kg')
    act(() => void vi.advanceTimersByTime(95_000))
    expect(restBar()).toHaveTextContent('1:35')
    // changing the reps of a set is no new set
    tap('Set 1: 5')
    expect(restBar()).toHaveTextContent('1:35')
    tap('Set 2: 5')
    expect(restBar()).toHaveTextContent('0:00')
  })

  it('goes away after an hour, and at the end it says so', () => {
    draw()
    tap('Set 1: 6', 'Set 2: 6', 'Set 3: 6')
    tap(/^Sample rows/, /^Sample rows/, /^Sample push/, /^Sample push/, /^Sample band/)
    expect(restBar()).toHaveTextContent("That's everything.Log day 10 when you're ready.")
    act(() => void vi.advanceTimersByTime(3_600_000))
    expect(restBar()).not.toHaveClass('on')
  })
})

describe('leaving and coming back', () => {
  it('everything I tapped is still there, also on another day', () => {
    const { unmount } = draw()
    tap('Set 1: 6', 'More weight for weighted pull ups', /^Sample rows/)
    fireEvent.change(screen.getByLabelText('Notes, only for me'), { target: { value: 'made up' } })
    unmount()
    vi.setSystemTime(new Date('2026-12-25T00:20:00'))
    draw()
    expect(button('Set 1: 6')).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('.weight')).toHaveTextContent('+20 kg')
    expect(button(/^Sample rows/)).toHaveAccessibleName('Sample rows 11 reps, 1 of 2 done. Add one')
    expect(screen.getByLabelText('Notes, only for me')).toHaveValue('made up')
    // the day I began, not the one after midnight
    expect(screen.getByLabelText('The day I trained')).toHaveValue('2026-12-24')
    expect(document.querySelector('.today')).toHaveTextContent(/^Thursday 24 December$/)
  })

  it('what I only looked at does not count as begun', () => {
    const { unmount } = draw()
    expect(localStorage.getItem(DRAFT_KEY)).toBeNull()
    unmount()
    vi.setSystemTime(new Date('2026-12-26T09:00:00'))
    draw()
    expect(document.body).toHaveTextContent('Today, Saturday 26 December')
  })
})

describe('logging it', () => {
  const full = () => tap('Set 1: 6', 'Set 2: 6', 'Set 3: 6', /^Sample rows/, /^Sample rows/, /^Sample push/)

  it('needs the reps of every set', () => {
    draw()
    tap('Set 1: 6', 'Log day 10')
    expect(screen.getByRole('alert')).toHaveTextContent('Tap the reps for every set of weighted pull ups first.')
    expect(stored(10).status).toBe('planned')
    tap('Set 2: 6')
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
  })

  it('writes it down, and shows what changed and what is next', () => {
    draw()
    full()
    fireEvent.change(screen.getByLabelText('Notes, only for me'), { target: { value: 'made up' } })
    tap('Log day 10')
    expect(stored(10)).toMatchObject({
      status: 'done',
      loggedAt: '2026-12-24',
      log: { lifts: { pullup: sets(17.5, 6, 6, 6) }, done: { 0: true, 1: false, 2: false }, notes: 'made up' },
    })
    expect(stored(13).lifts[0].load).toBe(22.5)
    expect(title()).toHaveTextContent('Day 10 logged')
    expect([...document.querySelectorAll('.res')].map((x) => x.textContent)).toEqual([
      'Pull ups 6, 6, 6 at +17.5 kg.Day 13 is now +22.5 kg.',
      'Next: day 11 SupersetsSaturday 26 December, or any day after. Nothing is owed.',
    ])
    expect(screen.getByRole('img', { name: '22.5 kg of plates on a chain' })).toBeInTheDocument()
    expect(document.body).toHaveTextContent('On the chain for day 13')
    expect(screen.getByRole('heading', { name: '9 sessions since October' })).toBeInTheDocument()
    expect(document.querySelectorAll('.tally .new')).toHaveLength(1)
    expect(restBar()).toBeNull()
    fireEvent.click(screen.getByRole('link', { name: 'My page' }))
    expect(screen.getByRole('link', { name: 'Start day 11' })).toBeInTheDocument()
  })

  it('a new best says so, and a weight that stays too', () => {
    draw()
    for (let i = 0; i < 7; i++) tap('More weight for weighted pull ups')
    tap('Set 1: 6', 'Set 2: 5', 'Set 3: 5', 'Log day 10')
    expect(document.querySelector('.res')).toHaveTextContent(
      'Pull ups 6, 5, 5 at +35 kg. A new best.Next time stays at +35 kg.',
    )
  })

  it('on another day than today, but never tomorrow', () => {
    draw()
    full()
    const date = screen.getByLabelText('The day I trained')
    expect(date).toHaveAttribute('max', '2026-12-24')
    fireEvent.change(date, { target: { value: '2026-12-25' } })
    tap('Log day 10')
    expect(screen.getByRole('alert')).toHaveTextContent("The day I trained hasn't come yet.")
    fireEvent.change(date, { target: { value: '2026-12-23' } })
    tap('Log day 10')
    expect(stored(10).loggedAt).toBe('2026-12-23')
  })

  it('when the browser has no room, it says so and nothing is lost', () => {
    draw()
    full()
    const real = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (k === 'kholysthenics-log-v1') throw new DOMException('full', 'QuotaExceededError')
      real.call(this, k, v)
    })
    tap('Log day 10')
    expect(screen.getByRole('alert')).toHaveTextContent('This browser has no room to save it. Nothing was logged.')
    expect(button('Set 3: 6')).toHaveAttribute('aria-pressed', 'true')
  })

  it('another device logged it first: it says so', () => {
    draw()
    full()
    const other = training().map((s) => (s.day === 10 ? { ...s, status: 'done', loggedAt: '2026-12-24', log: {} } : s))
    keepLog(other)
    tap('Log day 10')
    expect(screen.getByRole('alert')).toHaveTextContent('Day 10 is already logged.')
    expect(readTraining().sessions).toEqual(other)
  })
})

describe('skipping it', () => {
  it('needs a reason, moves no weight, and the next day is up', () => {
    draw()
    tap("Can't train? Skip day 10")
    expect(document.querySelector('.skip')).toHaveTextContent('The weights stay the same. Day 11 Supersets comes next.')
    tap('Skip day 10')
    expect(screen.getByRole('alert')).toHaveTextContent('Write why first')
    tap('Keep it')
    tap("Can't train? Skip day 10")
    fireEvent.change(screen.getByLabelText('Why? Only I can read this.'), { target: { value: 'made up' } })
    tap('Skip day 10')
    expect(stored(10)).toMatchObject({ status: 'skipped', skippedAt: '2026-12-24', skipReason: 'made up' })
    expect(title()).toHaveTextContent('Day 10 skipped')
    expect(document.body).toHaveTextContent('The weights stay the same.')
    expect(document.body).not.toHaveTextContent('sessions since')
    tap('Skipped it by mistake? Undo day 10')
    expect(stored(10).status).toBe('planned')
    expect(title()).toHaveTextContent('Day 10 Pull')
  })
})

describe('taking it back', () => {
  const log = () => {
    draw()
    tap('Set 1: 6', 'Set 2: 6', 'Set 3: 6', /^Sample hold/, /^Sample rows/, 'Log day 10')
  }

  it('right after, with every tap still there', () => {
    log()
    tap('Logged it by mistake? Undo day 10')
    expect(readTraining().sessions).toEqual(training())
    expect(title()).toHaveTextContent('Day 10 Pull')
    expect(button('Set 3: 6')).toHaveAttribute('aria-pressed', 'true')
    expect(button(/^Sample rows/)).toHaveAccessibleName(/1 of 2 done/)
    tap('Log day 10')
    expect(stored(10).status).toBe('done')
  })

  it('later, from the page', () => {
    log()
    fireEvent.click(screen.getByRole('link', { name: 'My page' }))
    tap('Logged it by mistake? Undo day 10')
    expect(title()).toHaveTextContent('Day 10 Pull')
    expect(readTraining().sessions).toEqual(training())
  })
})

describe('where it is saved', () => {
  it.each<[SyncView['status'] | 'none', string, string]>([
    ['saved', 'Kept on this device until I log it', 'Saved in my account'],
    ['saving', 'Kept on this device until I log it', 'Saving…'],
    ['offline', 'No internet. Kept on this device.', 'No internet. Saved on this device for now.'],
    ['error', 'Kept on this device until I log it', "Couldn't save to my account. It's safe on this device."],
    ['none', 'Kept on this device until I log it', 'Saved in this browser'],
  ])('%s', (status, before, after) => {
    draw(status === 'none' ? null : engineWith({ status, user: me }))
    const line = () => document.querySelector('.kept')
    expect(line()).toHaveTextContent(before)
    tap('Set 1: 6', 'Set 2: 6', 'Set 3: 6', 'Log day 10')
    expect(line()).toHaveTextContent(after)
  })
})
