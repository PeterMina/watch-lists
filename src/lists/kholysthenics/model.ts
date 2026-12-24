// My workouts, as this page keeps them: a small copy of what the Kholysthenics app holds. Everything on the
// page is worked out from them, so not one of my numbers is written in this code.

const TYPES = ['Pull', 'Push', 'Legs', 'Supersets'] as const
export type SessionType = (typeof TYPES)[number]
const STATUSES = ['planned', 'done', 'skipped'] as const

/** A lift with weight on top of my own */
export interface Lift {
  key: string
  name: string
  sets: number
  /** From this many reps to this many */
  lo: number
  hi: number
  /** The weight that's planned. None: my own weight only. */
  kg?: number
  best?: number
  /** What I did */
  got?: { reps: number[]; kg: number }
}

export interface Session {
  id: string
  day: number
  type: SessionType
  /** 'archive' for the days I wrote by hand, before the app */
  block: string
  status: (typeof STATUSES)[number]
  /** The day I did it */
  date?: string
  skill?: { name: string; target: string }
  lifts: Lift[]
  work: { slot: string; text: string }[]
  /** What I wrote that day, before the app */
  note: string
}

export interface Log {
  /** When the app last spoke to its own storage. The newer of two copies wins. */
  at: string
  /** In order */
  sessions: Session[]
}

const ARCHIVE = 'archive'

type Loose = Record<string, unknown>
const objects = (v: unknown): Loose[] =>
  Array.isArray(v) ? v.filter((x): x is Loose => typeof x === 'object' && x !== null) : []
const text = (v: unknown) => (typeof v === 'string' ? v : '')
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isDay = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))

function cleanLift(l: Loose): Lift[] {
  const { key, name, sets, lo, hi, kg, best, got } = l
  if (!text(key) || !text(name) || !isNumber(sets) || !isNumber(lo) || !isNumber(hi)) return []
  const { reps, kg: used } = (got ?? {}) as Loose
  const did = Array.isArray(reps) && reps.length > 0 && reps.every(isNumber) && isNumber(used)
  return [
    {
      key: text(key),
      name: text(name),
      sets,
      lo,
      hi,
      ...(isNumber(kg) && { kg }),
      ...(isNumber(best) && { best }),
      ...(did && { got: { reps, kg: used } }),
    },
  ]
}

function cleanSession(s: Loose): Session[] {
  const type = TYPES.find((t) => t === s.type)
  const status = STATUSES.find((x) => x === s.status)
  if (!text(s.id) || !isNumber(s.day) || !type || !status) return []
  if (status === 'done' && !isDay(s.date)) return []
  const skill = (s.skill ?? {}) as Loose
  return [
    {
      id: text(s.id),
      day: s.day,
      type,
      block: text(s.block),
      status,
      ...(isDay(s.date) && { date: s.date }),
      ...(text(skill.name) && { skill: { name: text(skill.name), target: text(skill.target) } }),
      lifts: objects(s.lifts).flatMap(cleanLift),
      work: objects(s.work)
        .map((w) => ({ slot: text(w.slot), text: text(w.text) }))
        .filter((w) => w.text),
      note: text(s.note),
    },
  ]
}

/** Turns whatever is stored into a good log. A copy without a session in it has no time, so it never wins. */
export function parseLog(stored: unknown): Log {
  const { at, sessions } = (stored ?? {}) as Loose
  const good = objects(sessions).flatMap(cleanSession)
  return { at: good.length && !Number.isNaN(Date.parse(text(at))) ? text(at) : '', sessions: good }
}

/** "Hold — tuck" -> "Hold, tuck" */
const comma = (v: unknown) => text(v).replace(/ — /g, ', ')

/**
 * The app's own sessions, with only what this page shows. My remarks after a session, and why I skipped one,
 * stay in the app.
 */
export function fromApp(app: unknown): Session[] {
  const order = (s: Loose) => (isNumber(s.order) ? s.order : 0)
  return objects(app)
    .sort((a, b) => Number(b.block === ARCHIVE) - Number(a.block === ARCHIVE) || order(a) - order(b))
    .flatMap((s) => {
      const logged = ((s.log as Loose | undefined)?.lifts ?? {}) as Loose
      const skill = (s.skill ?? {}) as Loose
      return cleanSession({
        ...s,
        id: s._id,
        date: s.status === 'done' ? s.loggedAt : undefined,
        skill: { name: comma(skill.name), target: skill.target },
        lifts: objects(s.lifts).map((l) => {
          const did = objects(logged[text(l.key)]).filter((d) => isNumber(d.reps) && isNumber(d.kg))
          return {
            ...l,
            lo: l.repMin,
            hi: l.repMax,
            kg: l.bodyweight ? undefined : l.load,
            // like the app: a session counts with its lightest set
            got: did.length ? { reps: did.map((d) => d.reps), kg: Math.min(...did.map((d) => d.kg as number)) } : null,
          }
        }),
        note: s.notesText,
      })
    })
}

const isDone = (s: Session): s is Session & { date: string } => s.status === 'done'
const doneIn = (log: Log) => log.sessions.filter(isDone)

export interface Block {
  sessions: Session[]
  /** The first and the last day in it */
  from: number
  to: number
  done: number
  skipped: number
  left: number
  next: Session | null
}

/** The block I'm in: the one with the next planned session, or the last one when everything is done. */
export function currentBlock({ sessions }: Log): Block | null {
  const mine = sessions.filter((s) => s.block !== ARCHIVE)
  const next = mine.find((s) => s.status === 'planned') ?? null
  const name = (next ?? mine.at(-1))?.block
  if (name === undefined) return null
  const block = mine.filter((s) => s.block === name)
  const days = block.map((s) => s.day)
  const count = (status: Session['status']) => block.filter((s) => s.status === status).length
  return {
    sessions: block,
    from: Math.min(...days),
    to: Math.max(...days),
    done: count('done'),
    skipped: count('skipped'),
    left: count('planned'),
    next,
  }
}

/** Every session I did outside this block, the newest first. */
export function journal(log: Log) {
  const block = currentBlock(log)?.sessions ?? []
  return doneIn(log)
    .filter((s) => !block.includes(s))
    .sort((a, b) => b.date.localeCompare(a.date) || b.day - a.day)
}

/** "6/5/4 at +12.5 kg", or "at +17.5 kg" when it's still planned */
const numbers = ({ kg, got }: Lift) => {
  const used = got?.kg ?? kg
  return [got?.reps.join('/'), kg !== undefined && used !== undefined && `at +${used} kg`].filter(Boolean).join(' ')
}

/** What a session was, or will be, in a few words. */
export function resultOf(s: Session): string {
  if (s.status === 'skipped') return 'Skipped'
  if (!s.lifts.length) return s.skill?.name ?? ''
  return s.lifts.map((l) => `${l.name} ${numbers(l)}`.trim()).join(', ')
}

/** The added weight of a session's first lift: what I did, or what's planned. None: my own weight only. */
export const kgOf = ({ lifts: [lift] }: Session): number | null =>
  lift?.kg === undefined ? null : (lift.got?.kg ?? lift.kg)

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
/** "2026-12" -> "December" */
const monthName = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1]
/** "2026-12-03" -> "3 December" */
export const dayText = (day: string) => `${Number(day.slice(8))} ${monthName(day)}`

export interface Month<S = Session> {
  /** "2026-12" */
  month: string
  /** "December", or "December 2026" when another year has one too */
  name: string
  sessions: S[]
}

/** The months sessions are in, in the order they come. */
export function byMonth<S extends { date: string }>(sessions: readonly S[]): Month<S>[] {
  const months = new Map<string, S[]>()
  for (const s of sessions) {
    const month = s.date.slice(0, 7)
    months.set(month, [...(months.get(month) ?? []), s])
  }
  const names = [...months.keys()].map(monthName)
  const twice = new Set(names).size < names.length
  return [...months].map(([month, list]) => ({
    month,
    name: twice ? `${monthName(month)} ${month.slice(0, 4)}` : monthName(month),
    sessions: list,
  }))
}

/** How many sessions I did each month. */
export const months = (log: Log) =>
  byMonth(doneIn(log).sort((a, b) => a.date.localeCompare(b.date))).map(({ month, name, sessions }) => ({
    month,
    name,
    done: sessions.length,
  }))

/** The month I began, with its year once that is over. */
export function since(log: Log, today: string): string {
  const first = months(log)[0]?.month ?? today
  return first.slice(0, 4) === today.slice(0, 4) ? monthName(first) : `${monthName(first)} ${first.slice(0, 4)}`
}

const BEST_NAMES: Record<string, string> = { pullup: 'Pull-ups', dip: 'Dips' }
/** The app has no lift for muscle-ups. I write them down: "Mu +5kg" */
const MUSCLE_UP = /\bmu \+(\d+(?:\.\d+)?) ?kg/gi

/** The most weight I added to each lift. */
export function bestLifts(log: Log): { name: string; kg: number }[] {
  const best = new Map<string, number>()
  const add = (name: string, kg: number) => {
    if (kg > (best.get(name) ?? 0)) best.set(name, kg)
  }
  for (const s of log.sessions)
    for (const { key, name, best: known, got } of s.lifts)
      // a lift with no best yet is still finding its weight
      if (known !== undefined)
        add(Object.hasOwn(BEST_NAMES, key) ? BEST_NAMES[key] : name, Math.max(known, got?.kg ?? 0))
  for (const s of doneIn(log))
    for (const [, kg] of [s.note, ...s.work.map((w) => w.text)].join('\n').matchAll(MUSCLE_UP))
      add('Muscle-ups', Number(kg))
  return [...best].map(([name, kg]) => ({ name, kg }))
}

/** The days I trained, from this day on. */
export const trainedOn = (log: Log, from: string) =>
  [...new Set(doneIn(log).map((s) => s.date))].filter((day) => day >= from).sort()

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25] as const
export type PlateKg = (typeof PLATES)[number]

/** The plates that make this weight, the heaviest first. */
export function platesOf(kg: number): PlateKg[] {
  const out: PlateKg[] = []
  for (const p of PLATES)
    while (kg >= p) {
      out.push(p)
      kg -= p
    }
  return out
}
