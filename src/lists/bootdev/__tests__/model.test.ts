import { describe, expect, it } from 'vitest'
import { countText, doneIn, nextItem, nextLine, setTick, stopsAround, summaryLine } from '../model'
import { bootdevPath as path, bootdevSummary, parseState, readFile, serializeState, ticksFileOf } from '../state'

const { steps } = path
const all = new Set(Object.keys(path.byId))
const idsOf = (number: number) => steps[number - 1].items.map((i) => i.id)
const ticked = (...ids: string[]) => new Set(ids)

describe('the real path', () => {
  it('has 24 stops in order, 16 courses and 8 projects, and 195 things to tick', () => {
    expect(steps.map((s) => s.number)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1))
    expect(steps.filter((s) => s.kind === 'Course')).toHaveLength(16)
    expect(path.total).toBe(195)
    expect(all.size).toBe(195)
    expect(steps[0].name).toBe('Learn Python for Beginners')
    expect(steps[23].name).toBe('Learn How to Find a Programming Job')
  })

  it('links every stop to its own page on boot.dev', () => {
    for (const s of steps) expect(s.url).toMatch(/^https:\/\/www\.boot\.dev\/courses\/[a-z0-9-]+$/)
    expect(new Set(steps.map((s) => s.url)).size).toBe(24)
  })

  it('has one thing to tick in each project of your own', () => {
    const own = steps.filter((s) => s.own)
    expect(own.map((s) => s.name)).toEqual(['Personal Project 1', 'Capstone Project'])
    for (const s of own) expect(s.items).toEqual([{ id: `${s.id}/done`, name: 'My project is finished' }])
  })

  it('names ids in words, so a chapter added later moves no ticks', () => {
    for (const id of all) expect(id).toMatch(/^[a-z0-9-]+\/[a-z0-9-]+$/)
  })
})

describe("what's next", () => {
  it('starts at the first chapter', () => {
    const next = nextItem(path, new Set())!
    expect(next.step.number).toBe(1)
    expect(next.number).toBe(1)
  })

  it('is the first gap, also when later chapters are ticked', () => {
    const next = nextItem(path, ticked(...idsOf(1), ...idsOf(2), ...idsOf(3), ...idsOf(4).slice(0, 4), idsOf(9)[0]))!
    expect(nextLine(next)).toBe('Chapter 5 of 11: Branching')
    expect(summaryLine(next)).toBe('Learn Git, chapter 5: Branching')
  })

  it('says it differently for a project of your own', () => {
    const next = nextItem(path, ticked(...steps.slice(0, 10).flatMap((s) => s.items.map((i) => i.id))))!
    expect(nextLine(next)).toBe('Make something of your own')
    expect(summaryLine(next)).toBe('Personal Project 1')
  })

  it('is nothing when all is done', () => expect(nextItem(path, all)).toBeNull())
})

it('counts chapters, and your own project in words', () => {
  expect(countText(steps[3], doneIn(steps[3], ticked(...idsOf(4).slice(0, 4))))).toBe('4 of 11 chapters')
  expect(countText(steps[10], 0)).toBe('Your own project')
  expect(countText(steps[10], 1)).toBe('Finished')
})

it('ticks and unticks without changing the old set', () => {
  const before = ticked(idsOf(1)[0])
  expect([...setTick(before, idsOf(1)[1], true)]).toEqual(idsOf(1).slice(0, 2))
  expect(setTick(before, idsOf(1)[0], false).size).toBe(0)
  expect(before.size).toBe(1)
})

describe('the seven gems on the home page', () => {
  it('start at the first stop', () => {
    expect(stopsAround(path, new Set())).toEqual({ fills: [0, 0, 0, 0, 0, 0, 0], at: 0 })
  })
  it('keep your stop in the middle', () => {
    const watched = ticked(...steps.slice(0, 9).flatMap((s) => s.items.map((i) => i.id)))
    expect(stopsAround(path, watched)).toEqual({ fills: [1, 1, 1, 0, 0, 0, 0], at: 3 })
  })
  it('are all lit at the end, with none marked as yours', () => {
    expect(stopsAround(path, all)).toEqual({ fills: [1, 1, 1, 1, 1, 1, 1], at: -1 })
  })
})

describe('what is stored', () => {
  it('drops ids it does not know, and survives anything broken', () => {
    expect(serializeState(parseState({ watched: [idsOf(1)[0], 'nope', 3, null] }))).toEqual({ watched: [idsOf(1)[0]] })
    for (const bad of [null, 1, 'x', [], {}, { watched: 'x' }]) expect(parseState(bad).watched.size).toBe(0)
  })

  it('comes back the same from a file', () => {
    const state = { watched: ticked(idsOf(1)[0], idsOf(4)[2]) }
    const file = ticksFileOf(state, '2026-12-23')
    expect(file.name).toBe('bootdev-log-ticks-2026-12-23.json')
    expect(readFile(file.name, file.text)).toMatchObject({ ok: true, count: 2, state })
    expect(readFile('x.json', 'not json')).toMatchObject({ ok: false })
  })

  it('makes the home page card', () => {
    expect(bootdevSummary({ watched: ticked(...idsOf(1)) })).toMatchObject({ done: 15, total: 195 })
    expect(bootdevSummary({ watched: all })).toMatchObject({ next: null, done: 195 })
  })
})
