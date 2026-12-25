import { describe, expect, it } from 'vitest'
import { bestLifts, currentBlock, journal, logOf, months, platesOf, resultOf, since, trainedOn } from '../model'
import type { TrainingSession } from '../training'
import { sampleSessions } from './sample'

const of = (sessions: TrainingSession[]) => logOf({ sessions })
const log = () => of(sampleSessions())
const TODAY = '2026-12-24'

describe('what the pages show', () => {
  it('every session, with only what they need', () => {
    const { sessions } = log()
    expect(sessions.map((s) => s.day)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(sessions[6]).toEqual({
      id: 'block-7',
      day: 7,
      type: 'Pull',
      block: '7-12',
      status: 'done',
      date: '2026-12-20',
      skill: { name: 'Sample hold, tuck', target: '4 × 9 sec' },
      lifts: [
        {
          key: 'pullup',
          name: 'Weighted pull ups',
          sets: 3,
          lo: 4,
          hi: 6,
          kg: 12.5,
          best: 32.5,
          got: { reps: [6, 5, 4], kg: 12.5 },
        },
      ],
      work: sampleSessions()[6].work,
      note: '',
      remark: 'a private remark',
    })
    expect(sessions[7]).toMatchObject({ status: 'skipped', remark: 'a private reason' })
    expect(sessions[9]).toMatchObject({ status: 'planned', remark: '' })
  })

  it('in order: the old ones first, whatever order the file has', () => {
    expect(of(sampleSessions().reverse())).toEqual(log())
  })
})

describe('where I am', () => {
  it('the block, and the next session in it', () => {
    const block = currentBlock(log())!
    expect(block.sessions.map((s) => s.day)).toEqual([7, 8, 9, 10, 11, 12])
    expect([block.from, block.to, block.done, block.skipped, block.left]).toEqual([7, 12, 2, 1, 3])
    expect(block.next?.day).toBe(10)
  })

  it('when a new block starts, the finished one goes to the journal', () => {
    const app = sampleSessions().map((s) =>
      s.block === '7-12' ? { ...s, status: 'done' as const, loggedAt: '2026-12-23' } : s,
    )
    const finished = of(app)
    expect(currentBlock(finished)).toMatchObject({ from: 7, to: 12, left: 0, next: null })
    const fresh = { ...sampleSessions()[9], _id: 'new', day: 13, order: 13, block: '13-13' }
    const later = of([...app, fresh])
    expect(currentBlock(later)).toMatchObject({ from: 13, to: 13, next: { day: 13 } })
    expect(journal(later).map((s) => s.day)).toContain(12)
    expect(journal(finished).map((s) => s.day)).not.toContain(12)
  })

  it('no block at all', () => {
    expect(currentBlock(of(sampleSessions().slice(0, 6)))).toBeNull()
  })

  it('what each session was', () => {
    expect(log().sessions.slice(6).map(resultOf)).toEqual([
      'Weighted pull ups 6/5/4 at +12.5 kg',
      'Skipped',
      'Weighted dips 6/6/6 at +17.5 kg',
      'Weighted pull ups at +17.5 kg',
      'Sample hold, tuck',
      'Pistol squat',
    ])
  })
})

describe('all of it', () => {
  it('counts the sessions of each month, done ones only', () => {
    expect(months(log())).toEqual([
      { month: '2026-10', name: 'October', done: 2 },
      { month: '2026-11', name: 'November', done: 4 },
      { month: '2026-12', name: 'December', done: 2 },
    ])
    expect(since(log(), TODAY)).toBe('October')
    expect(since(log(), '2027-01-02')).toBe('October 2026')
  })

  it('names the year when a month comes twice', () => {
    const again = { ...sampleSessions()[0], _id: 'later', loggedAt: '2027-10-01', order: 7 }
    const names = months(of([...sampleSessions().slice(0, 6), again])).map((m) => m.name)
    expect(names).toEqual(['October 2026', 'November 2026', 'October 2027'])
  })

  it('the journal: what is not in this block, newest first', () => {
    expect(journal(log()).map((s) => s.day)).toEqual([6, 5, 4, 3, 2, 1])
  })

  it('finds my best lifts: the log knows two, and the muscle-ups are in my notes', () => {
    expect(bestLifts(log())).toEqual([
      { name: 'Pull-ups', kg: 32.5 },
      { name: 'Dips', kg: 27.5 },
      { name: 'Muscle-ups', kg: 7.5 },
    ])
  })

  it('a heavier set than the best is the best, and a lift with no weight yet is left out', () => {
    const app = sampleSessions().slice(6, 7)
    app[0].log = { lifts: { pullup: [6, 6, 6].map((reps) => ({ reps, kg: 35 })) } }
    expect(bestLifts(of(app))).toEqual([{ name: 'Pull-ups', kg: 35 }])
  })

  it('a planned session is no best', () => {
    const app = sampleSessions().slice(9, 10)
    app[0].work = [{ slot: 'Volume', text: 'Mu +20kg 1×1' }]
    expect(bestLifts(of(app))).toEqual([{ name: 'Pull-ups', kg: 32.5 }])
  })

  it('the days I trained, from a day on', () => {
    expect(trainedOn(log(), '2026-12-21')).toEqual(['2026-12-23'])
    expect(trainedOn(log(), '2026-12-20')).toEqual(['2026-12-20', '2026-12-23'])
  })
})

describe('the plates', () => {
  it.each([
    [40, [25, 15]],
    [17.5, [15, 2.5]],
    [21.25, [20, 1.25]],
    [60, [25, 25, 10]],
    [0, []],
  ])('%d kg', (kg, plates) => {
    expect(platesOf(kg)).toEqual(plates)
  })
})
