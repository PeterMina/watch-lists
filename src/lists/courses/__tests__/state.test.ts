import { describe, expect, it } from 'vitest'
import { SYNCED } from '../../../sync/lists'
import { reconcile, sameList } from '../../../sync/plan'
import {
  clearTicks,
  coursesSummary,
  fileOf,
  mergeLessons,
  parseState,
  readFile,
  serializeState,
  STORAGE_KEY,
} from '../state'
import { sample, stored } from './sample'

const state = (s?: object) => parseState(stored(s))
const text = (o: unknown) => JSON.stringify(o)

describe('what is stored', () => {
  it('is read back the same', () => {
    const raw = stored({ watched: ['hi', '1.1'], tried: ['1.1'], posted: ['2026-12-24T12:00:00.000Z'] })
    expect(serializeState(parseState(serializeState(parseState(raw))))).toEqual(serializeState(parseState(raw)))
    expect(serializeState(parseState(raw))).toMatchObject({ watched: ['hi', '1.1'], tried: ['1.1'] })
  })

  it('keeps the ticks of lessons it does not know, and drops what is broken', () => {
    const s = state({
      watched: ['hi', 'gone', 'hi', 3],
      tried: 'x',
      posted: ['yesterday', '2026-12-24T12:00:00.000Z', null],
    })
    expect([...s.watched]).toEqual(['hi', 'gone'])
    expect([...s.tried]).toEqual([])
    expect(s.posted).toEqual(['2026-12-24T12:00:00.000Z'])
    expect(coursesSummary(s)[0]).toMatchObject({ done: 1, total: 8 })
    for (const bad of [null, 'x', 5, []])
      expect(serializeState(parseState(bad))).toEqual({ lessons: {}, watched: [], tried: [], posted: [] })
  })

  it('has the videos in order, each once, and never more than 100', () => {
    const at = (n: number) => new Date(Date.UTC(2026, 11, 24, 12, 0, n)).toISOString()
    const many = Array.from({ length: 103 }, (_, i) => at(i))
    expect(state({ posted: [...many].reverse().concat(many) }).posted).toEqual(many.slice(0, 100))
  })
})

describe('on two devices', () => {
  /** One device syncs, then the other, then the first hears about it. */
  function sync(base: unknown, one: unknown, two: unknown) {
    const { normalize } = SYNCED[STORAGE_KEY]
    const start = base === undefined ? undefined : normalize(base)
    const first = reconcile(STORAGE_KEY, start, one, start)
    const cloud = first.send ?? first.merged
    const second = reconcile(STORAGE_KEY, start, two, cloud)
    const after = second.send ?? cloud
    const back = reconcile(STORAGE_KEY, first.merged, first.setLocal ?? one, after)
    expect(back.send).toBeUndefined()
    expect(sameList(STORAGE_KEY, back.merged, second.merged)).toBe(true)
    return back.merged as ReturnType<typeof serializeState>
  }

  it('keeps the ticks and the videos of both', () => {
    const a = '2026-12-24T12:00:00.000Z'
    const b = '2026-12-24T13:00:00.000Z'
    const m = sync(
      stored({ watched: ['hi'] }),
      stored({ watched: ['hi', '1.1'], tried: ['1.1'], posted: [a] }),
      stored({ watched: ['f1-1'], posted: [b] }),
    )
    expect([...m.watched].sort()).toEqual(['1.1', 'f1-1'])
    expect(m.tried).toEqual(['1.1'])
    expect(m.posted).toEqual([a, b])
  })

  it('a new device gets the lessons and gives nothing back', () => {
    const cloud = SYNCED[STORAGE_KEY].normalize(stored({ watched: ['hi'] }))
    const step = reconcile(STORAGE_KEY, undefined, null, cloud)
    expect(step.setLocal).toEqual(cloud)
    expect(step.send).toBeUndefined()
  })

  it('an empty device never empties the lessons in the account', () => {
    const agreed = SYNCED[STORAGE_KEY].normalize(stored({ watched: ['hi'] }))
    const step = reconcile(STORAGE_KEY, agreed, null, agreed)
    expect(step.merged).toMatchObject({ lessons: (agreed as { lessons: object }).lessons })
  })

  it('takes the newer lessons of each course, whichever side changed them', () => {
    const old = parseState(stored()).lessons
    const film = parseState({ lessons: { film: { ...sample.film, url: 'https://example.com/new' } } }).lessons.film
    const stage = parseState({ lessons: { stage: { ...sample.stage, url: 'https://example.com/new' } } }).lessons.stage
    expect(mergeLessons(old, { ...old, film }, old)).toEqual({ ...old, film })
    expect(mergeLessons(old, old, { ...old, film })).toEqual({ ...old, film })
    expect(mergeLessons(old, { ...old, film }, { ...old, stage })).toEqual({ stage, film })
  })

  it('a side without a course has nothing to say about it', () => {
    const all = parseState(stored()).lessons
    expect(mergeLessons(undefined, {}, all)).toEqual(all)
    expect(mergeLessons(undefined, all, {})).toEqual(all)
    expect(mergeLessons(all, {}, all)).toEqual(all)
    expect(mergeLessons(all, { film: all.film }, { stage: all.stage })).toEqual(all)
  })

  it('agrees when both post the last video', () => {
    const at = (n: number) => new Date(Date.UTC(2026, 11, 24, 12, 0, n)).toISOString()
    const base = Array.from({ length: 99 }, (_, i) => at(i))
    const early = sync(
      stored({ posted: base }),
      stored({ posted: [...base, at(200)] }),
      stored({ posted: [...base, at(300)] }),
    )
    const late = sync(
      stored({ posted: base }),
      stored({ posted: [...base, at(300)] }),
      stored({ posted: [...base, at(200)] }),
    )
    expect(early.posted).toEqual([...base, at(200)])
    expect(late.posted).toEqual(early.posted)
  })
})

describe('Clear', () => {
  it('takes the ticks and the videos away, and keeps the lessons', () => {
    const before = state({ watched: ['hi'], tried: ['1.1'], posted: ['2026-12-24T12:00:00.000Z'] })
    const after = clearTicks(before)
    expect(serializeState(after)).toEqual({ ...serializeState(state()), lessons: serializeState(before).lessons })
    const { hasTicks, normalize } = SYNCED[STORAGE_KEY]
    expect(hasTicks(normalize(stored()))).toBe(false)
    expect(hasTicks(normalize(stored({ watched: ['hi'] })))).toBe(true)
    expect(hasTicks(normalize(stored({ tried: ['1.1'] })))).toBe(true)
    expect(hasTicks(normalize(stored({ posted: ['2026-12-24T12:00:00.000Z'] })))).toBe(true)
  })
})

describe('the file', () => {
  const now = state({ watched: ['hi', '1.1'], tried: ['1.1'], posted: ['2026-12-24T12:00:00.000Z'] })

  it('holds everything, and loads back the same', () => {
    const f = fileOf(now, '2026-12-24')
    expect(f).toMatchObject({ name: 'my-courses-2026-12-24.json', count: 4 })
    const r = readFile(parseState(null), f.name, f.text)
    expect(r).toMatchObject({
      count: 4,
      message: `Loaded 11 lessons and 4 ticks from "${f.name}", saved on 24 December 2026.`,
    })
    expect(r.ok && serializeState(r.state)).toEqual(serializeState(now))
  })

  it('with only lessons brings them in and keeps my ticks, without asking', () => {
    const film = { ...sample.film, url: 'https://example.com/new' }
    const r = readFile(now, 'lessons.json', text({ lessons: { ...sample, film } }))
    expect(r).toMatchObject({
      ok: true,
      keeps: true,
      message: 'Loaded 11 lessons from "lessons.json". Your ticks are kept.',
    })
    if (!r.ok) return
    expect(r.state.lessons.film?.url).toBe('https://example.com/new')
    expect(serializeState(r.state)).toMatchObject({ watched: ['hi', '1.1'], tried: ['1.1'] })
    expect(r.state.posted).toHaveLength(1)
  })

  it('from before my lessons were changed brings the old ticks back, not the old lessons', () => {
    const backup = fileOf(now).text
    const film = { ...sample.film, url: 'https://example.com/new' }
    const changed = parseState(stored({ lessons: { ...sample, film }, watched: ['1.2'] }))
    const r = readFile(changed, 'backup.json', backup)
    expect(r).toMatchObject({ ok: true, count: 4, keeps: false })
    expect(r.message).toMatch(/^Loaded 4 ticks from "backup.json"/)
    expect(r.ok && r.state.lessons).toEqual(changed.lessons)
    expect(r.ok && [...r.state.watched]).toEqual(['hi', '1.1'])
  })

  it('says it when one tick loses its lesson', () => {
    const one = { url: '', parts: [{ id: 'intro', title: 'Hello', lessons: [{ id: 'hi', title: 'Welcome' }] }] }
    expect(readFile(now, 'x.json', text({ lessons: { stage: one } })).message).toMatch(/but 1 of them doesn't match/)
  })

  it('never shows a lesson that would be gone after a reload', () => {
    const clash = { parts: [{ id: 'f', title: 'F', lessons: [{ id: 'hi', title: 'Same id' }] }] }
    const r = readFile(now, 'x.json', text({ lessons: { film: clash } }))
    expect(r.ok && serializeState(r.state)).toEqual(r.ok && serializeState(parseState(serializeState(r.state))))
  })

  it('with only one course leaves the other one, and its ticks, alone', () => {
    const r = readFile(now, 'film.json', text({ lessons: { film: sample.film } }))
    expect(r.ok && r.state.lessons).toEqual(now.lessons)
    expect(r.ok && [...r.state.watched]).toEqual(['hi', '1.1'])
  })

  it('with other lessons keeps the old ticks stored, and says they are not counted', () => {
    const stage = { url: '', parts: [{ id: 'one', title: 'One', lessons: [{ id: 'new', title: 'New' }] }] }
    const r = readFile(now, 'new.json', text({ lessons: { stage } }))
    expect(r).toMatchObject({
      keeps: true,
      message: 'Loaded 1 lesson from "new.json". Your ticks are kept, but 2 of them don\'t match any lesson now.',
    })
    expect(r.ok && [...r.state.watched]).toEqual(['hi', '1.1'])
    expect(r.ok && coursesSummary(r.state)[0]).toMatchObject({ done: 0, total: 1 })
  })

  it('with only ticks uses the lessons I have', () => {
    const r = readFile(now, 'ticks.json', text({ watched: ['1.2'] }))
    expect(r.ok && [...r.state.watched]).toEqual(['1.2'])
    expect(r.ok && r.state.lessons.stage?.parts).toHaveLength(4)
  })

  it.each([
    ['nonsense', '{'],
    ['another list', text({ watched: ['iron-man'] })],
    ['no lessons in it', text({ lessons: { stage: { parts: [] } } })],
    ['nothing', 'null'],
  ])('with %s changes nothing', (_what, content) => {
    const r = readFile(now, 'x.json', content)
    expect(r.ok).toBe(false)
    expect(!r.ok && r.message).toMatch(/Nothing changed\.$/)
  })
})

describe('the home card', () => {
  it('has the next lesson and the numbers of each course', () => {
    expect(coursesSummary(state({ watched: ['hi'] }))).toEqual([
      { id: 'stage', name: 'STAGE Academy', next: '1.1 Stand', done: 1, total: 8, lamps: ['on', 'off', 'half', 'off'] },
      { id: 'film', name: 'ماستركلاس صناعة المحتوى', next: 'ما هي الفكرة؟', done: 0, total: 3, lamps: ['half', 'off'] },
    ])
  })
  it('is empty before there are lessons', () => {
    expect(coursesSummary(parseState(null))).toEqual([])
  })
})
