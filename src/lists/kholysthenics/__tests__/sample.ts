// Made-up workouts, in the shape my training log keeps them. The real ones are private.

import { STORAGE_KEY } from '../state'
import type { TrainingSession } from '../training'

const past = (day: number, type: string, loggedAt: string, notesText: string) => ({
  _id: `past-${day}`,
  day,
  type,
  week: 1,
  order: day,
  block: 'archive',
  status: 'done',
  loggedAt,
  lifts: [],
  work: [],
  log: {},
  title: `Sample ${day}`,
  notesText,
  historical: true,
})

const lift = (key: string, name: string, load: number, best: number | null, more: object = {}) => ({
  key,
  name,
  load,
  sets: 3,
  repMin: 4,
  repMax: 6,
  best,
  ...more,
})

const next = (day: number, type: string, more: object = {}) => ({
  _id: `block-${day}`,
  day,
  type,
  week: 2,
  order: day,
  block: '7-12',
  status: 'planned',
  loggedAt: null as string | null,
  skill: { name: 'Sample hold — tuck', target: '4 × 9 sec' },
  lifts: [] as object[],
  work: [
    { slot: 'Volume', text: 'Sample rows 11×2 sets' },
    { slot: 'Volume', text: 'Sample push ups 13×2 sets' },
    { slot: 'Access.', text: 'Sample band pulls' },
  ],
  log: {} as object,
  ...more,
})

const done = (loggedAt: string, lifts: object = {}) => ({
  status: 'done',
  loggedAt,
  log: { lifts, done: { 0: true }, notes: 'a private remark' },
})
const sets = (kg: number, ...reps: number[]) => reps.map((r) => ({ reps: r, kg }))

/** Six days from before the app, then a block: 7 and 9 are done, 8 is skipped, 10 is next. */
export const sampleSessions = () =>
  [
    past(1, 'Pull', '2026-10-02', 'Sample chin ups\nMu +2.5kg 2×2 sets'),
    past(2, 'Push', '2026-10-05', 'Sample dips'),
    past(3, 'Legs', '2026-11-06', 'Sample squats'),
    past(4, 'Supersets', '2026-11-09', 'Sample circuit, 1 MU +7.5kg'),
    past(5, 'Pull', '2026-11-12', 'Sample rows'),
    past(6, 'Push', '2026-11-15', 'Sample planks'),
    next(7, 'Pull', {
      ...done('2026-12-20', { pullup: sets(12.5, 6, 5, 4) }),
      lifts: [lift('pullup', 'Weighted pull ups', 12.5, 32.5)],
    }),
    next(8, 'Legs', {
      status: 'skipped',
      skippedAt: '2026-12-21',
      skipReason: 'a private reason',
      lifts: [lift('squat', 'Squat', 5, null)],
    }),
    next(9, 'Push', {
      ...done('2026-12-23', { dip: sets(17.5, 6, 6, 6) }),
      lifts: [lift('dip', 'Weighted dips', 17.5, 27.5)],
    }),
    next(10, 'Pull', { lifts: [lift('pullup', 'Weighted pull ups', 17.5, 32.5)] }),
    next(11, 'Supersets'),
    next(12, 'Legs', { lifts: [lift('squat', 'Pistol squat', 0, null, { bodyweight: true })] }),
  ] as TrainingSession[]

/** Puts a log in this browser. */
export const keepLog = (sessions: unknown = sampleSessions()) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessions }))

/** The sample with day 10 logged */
export const day10Done = () =>
  sampleSessions().map((s) =>
    s.day === 10 ? { ...s, ...done('2026-12-24', { pullup: sets(17.5, 6, 6, 6) }) } : s,
  ) as TrainingSession[]
