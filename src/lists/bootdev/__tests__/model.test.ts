import { describe, expect, it } from 'vitest'
import { countText, doneIn, nextItem, nextLine, pathDone, setTick, STAGES, stepsOf, summaryLine, talk } from '../model'
import { bootdevPath as path, bootdevSummary, parseState, readFile, serializeState, ticksFileOf } from '../state'

const { steps } = path
const all = new Set(steps.flatMap((s) => s.items.map((i) => i.id)))
const others = path.more.flatMap((g) => g.steps)
const extras = others.flatMap((s) => s.items.map((i) => i.id))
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

describe('the courses beside the path', () => {
  it('are 20, C first, and none of them is on the path', () => {
    expect(others).toHaveLength(20)
    expect(others[0].name).toBe('Learn C')
    expect(others[0].items).toHaveLength(14)
    expect(new Set([...steps, ...others].map((s) => s.url)).size).toBe(44)
    for (const s of others) expect(s.url).toMatch(/^https:\/\/www\.boot\.dev\/courses\/[a-z0-9-]+$/)
  })

  it('have ids of their own, each known to the page', () => {
    expect(new Set([...all, ...extras]).size).toBe(all.size + extras.length)
    expect(Object.keys(path.byId)).toHaveLength(all.size + extras.length)
    for (const id of extras) expect(id).toMatch(/^[a-z0-9-]+\/[a-z0-9-]+$/)
  })

  it('leave the path alone: what is next, the count and the talk stay', () => {
    const some = idsOf(1)
    const both = ticked(...some, ...extras)
    expect(nextItem(path, both)).toEqual(nextItem(path, ticked(...some)))
    expect(pathDone(path, both)).toBe(15)
    expect(talk(path, ticked(...extras))).toEqual(talk(path, ticked()))
    expect(bootdevSummary({ watched: both })).toEqual(bootdevSummary({ watched: ticked(...some) }))
    expect(bootdevSummary({ watched: ticked(...all, ...extras) })).toEqual({ next: null, done: 195, total: 195 })
  })

  it('are kept with your ticks, in the browser and in a file', () => {
    const state = { watched: ticked(idsOf(1)[0], extras[0]) }
    expect(parseState(serializeState(state))).toEqual(state)
    expect(readFile('x.json', ticksFileOf(state).text)).toMatchObject({ ok: true, count: 2, state })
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

describe('the three parts', () => {
  it('hold every stop once, in order', () => {
    expect(STAGES.flatMap((s) => stepsOf(path, s))).toEqual(steps)
  })
})

describe('the talk with the mentor', () => {
  const upTo = (count: number) => steps.slice(0, count).flatMap((s) => s.items.map((i) => i.id))
  const at = (...ids: string[]) => talk(path, ticked(...ids))

  it('starts with where to begin', () => {
    expect(at()).toEqual({
      you: "I'm new here. Where do I start?",
      does: 'Opens a new book',
      says: 'Learn Python for Beginners, chapter 1: Introduction. After that, 14 more chapters in this course.',
    })
  })

  it('goes from chapter to chapter, and counts what is left', () => {
    const { length } = idsOf(4)
    expect(at(idsOf(1)[0]).you).toBe("I finished chapter 1 of Learn Python for Beginners. What's next?")
    expect(at(...upTo(3), ...idsOf(4).slice(0, 4))).toEqual({
      you: "I finished chapter 4 of Learn Git. What's next?",
      does: 'Turns the page',
      says: 'Chapter 5: Branching. After that, 6 more chapters in this course.',
    })
    expect(at(...upTo(3), ...idsOf(4).slice(0, length - 2)).says).toContain('1 more chapter in this course.')
    expect(at(...upTo(3), ...idsOf(4).slice(0, length - 1)).says).toContain("It's the last one here.")
  })

  it('names the stop before, when you start a new one', () => {
    const t = at(...upTo(2))
    expect(t.you).toBe("I finished Learn Linux. What's next?")
    expect(t.says).toMatch(/^Build a BookBot, chapter 1: .* in this project\.$/)
  })

  it('has no chapters for a project of your own', () => {
    expect(at(...upTo(10)).says).toMatch(/^Personal Project 1\. No chapters this time/)
  })

  it('ends when the path is done', () => expect(at(...all).says).toMatch(/^Every one of the 24 stops is done/))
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
    expect(bootdevSummary({ watched: ticked(...idsOf(1)) })).toEqual({
      next: 'Learn Linux, chapter 1: The Command Line',
      done: 15,
      total: 195,
    })
    expect(bootdevSummary({ watched: all })).toMatchObject({ next: null, done: 195 })
  })
})
