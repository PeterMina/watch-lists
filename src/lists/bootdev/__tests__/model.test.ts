import { describe, expect, it } from 'vitest'
import { SYNCED } from '../../../sync/lists'
import { reconcile } from '../../../sync/plan'
import {
  countText,
  doneIn,
  lessonsDone,
  markChapter,
  markLesson,
  nextItem,
  nextLesson,
  nextLine,
  pathDone,
  setTick,
  stepsOf,
  summaryLine,
  talk,
  type Marks,
} from '../model'
import {
  bootdevPath as path,
  bootdevPaths as paths,
  bootdevSummary,
  mergeStored,
  parseState,
  pathOf,
  readFile,
  serializeState,
  STORAGE_KEY,
  ticksFileOf,
  type BootdevState,
  type BootdevStored,
} from '../state'
import firstIds from './first-ids.json'

const { steps, stages } = path
const all = new Set(steps.flatMap((s) => s.items.map((i) => i.id)))
const others = path.more.flatMap((g) => g.steps)
const extras = others.flatMap((s) => s.items.map((i) => i.id))
const idsOf = (number: number) => steps[number - 1].items.map((i) => i.id)
const ticked = (...ids: string[]) => new Set(ids)
const stateOf = (watched: Iterable<string>, more: Partial<BootdevState> = {}): BootdevState => ({
  watched: new Set(watched),
  lessons: new Set(),
  path: 'go',
  ...more,
})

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
    for (const s of own) expect(s.items).toEqual([{ id: `${s.id}/done`, name: 'My project is finished', lessons: [] }])
  })

  it('names ids in words, so a chapter added later moves no ticks', () => {
    for (const id of all) expect(id).toMatch(/^[a-z0-9-]+\/[a-z0-9-]+$/)
  })
})

describe('the ticks from before there were four paths', () => {
  it('have the same ids, in the same order', () => expect([...all]).toEqual(firstIds))

  it('come back exactly as they were, on the path they were on', () => {
    const before = firstIds.slice(0, 40)
    const state = parseState({ watched: before })
    expect([...state.watched]).toEqual(before)
    expect([state.lessons.size, state.path]).toEqual([0, 'go'])
    expect(bootdevSummary(state)).toMatchObject({ done: 40, total: 195 })
  })
})

it('a ticks file saved before there were four paths still loads, and leaves you on your path', () => {
  const { text } = ticksFileOf(stateOf(firstIds.slice(0, 5)))
  const before = JSON.parse(text)
  delete before.path
  const r = readFile('ticks.json', JSON.stringify(before), 'data')
  expect(r).toMatchObject({ ok: true, count: 5, state: stateOf(firstIds.slice(0, 5), { path: 'data' }) })
})

describe('the four paths', () => {
  it.each([
    ['go', 24, 16, 195],
    ['typescript', 25, 17, 209],
    ['devops', 20, 16, 181],
    ['data', 17, 12, 136],
  ] as const)('%s has %i stops, %i of them courses, and %i things to tick', (id, stops, courses, total) => {
    const p = pathOf(id)
    expect(p.steps.map((s) => s.number)).toEqual(Array.from({ length: stops }, (_, i) => i + 1))
    expect(p.steps.filter((s) => s.kind === 'Course')).toHaveLength(courses)
    expect(p.total).toBe(total)
    expect(p.steps[0].name).toBe('Learn Python for Beginners')
    expect(p.steps.at(-1)!.name).toBe('Learn How to Find a Programming Job')
    expect(p.stages.flatMap((s) => stepsOf(p, s))).toEqual(p.steps)
  })

  it('each show all 53 courses: the ones on the path, and the rest under it', () => {
    for (const p of paths) {
      const rest = p.more.flatMap((t) => t.steps)
      expect(new Set([...p.steps, ...rest].map((s) => s.id)).size).toBe(53)
      expect(p.steps.length + rest.length).toBe(53)
      expect(rest.every((s) => s.number === 0)).toBe(true)
      expect(Object.keys(p.byId).sort()).toEqual(Object.keys(path.byId).sort())
    }
    expect(others[0].name).toBe('Learn C')
    expect(others[0].items).toHaveLength(14)
  })

  it('a course that is on all four counts on all four', () => {
    const watched = ticked(...idsOf(1))
    expect(paths.map((p) => pathDone(p, watched))).toEqual([15, 15, 15, 15])
  })

  it('have names you can tell apart, also for the same course in two languages', () => {
    for (const p of paths) {
      const names = [...p.steps, ...p.more.flatMap((t) => t.steps)].map((s) => s.name)
      expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
    }
  })

  it('the home page card follows the one you choose', () => {
    expect(bootdevSummary(stateOf(idsOf(1), { path: 'data' }))).toEqual({
      title: 'the Data Analyst path with Python',
      next: 'Learn Linux, chapter 1: The Command Line',
      done: 15,
      total: 136,
    })
  })
})

describe('the courses beside the path', () => {
  it('leave the path alone: what is next, the count and the talk stay', () => {
    const some = idsOf(1)
    const both = ticked(...some, ...extras)
    expect(nextItem(path, both)).toEqual(nextItem(path, ticked(...some)))
    expect(pathDone(path, both)).toBe(15)
    expect(talk(path, ticked(...extras))).toEqual(talk(path, ticked()))
    expect(bootdevSummary(stateOf(both))).toEqual(bootdevSummary(stateOf(some)))
    expect(bootdevSummary(stateOf([...all, ...extras]))).toMatchObject({ next: null, done: 195, total: 195 })
  })
})

describe('the lessons', () => {
  const item = steps[3].items[4] // Learn Git, Branching
  const ids = item.lessons.map((l) => l.id)
  const nothing: Marks = { watched: ticked(), lessons: ticked() }
  const items = Object.values(path.byId).map(({ step, index }) => step.items[index])

  it('are 3029, each with an id of its own inside its chapter', () => {
    const every = items.flatMap((i) => i.lessons.map((l) => l.id))
    expect(every).toHaveLength(3029)
    expect(new Set([...every, ...Object.keys(path.byId)]).size).toBe(3029 + Object.keys(path.byId).length)
    for (const i of items) for (const l of i.lessons) expect(l.id.startsWith(`${i.id}/`)).toBe(true)
    // two lessons with one name
    expect(every).toContain('learn-docker/publish/publishing-to-docker-hub-2')
  })

  it('are in every chapter, and in no project of your own', () => {
    for (const { step } of Object.values(path.byId))
      for (const i of step.items) expect(i.lessons.length > 0).toBe(!step.own)
  })

  it('the last one ticks the chapter, in any order', () => {
    let m = nothing
    for (const id of [...ids].reverse().slice(0, -1)) m = markLesson(m, item, id, true)
    expect([m.watched.size, m.lessons.size]).toEqual([0, ids.length - 1])
    expect(nextLesson(item, m.lessons)).toMatchObject({ number: 1, lesson: item.lessons[0] })
    m = markLesson(m, item, ids[0], true)
    expect([[...m.watched], m.lessons.size]).toEqual([[item.id], 0])
    expect(lessonsDone(item, m)).toBe(ids.length)
  })

  it('one unticked in a finished chapter opens the chapter again, and keeps the others', () => {
    const m = markLesson({ watched: ticked(item.id), lessons: ticked() }, item, ids[2], false)
    expect(m.watched.size).toBe(0)
    expect([...m.lessons]).toEqual(ids.filter((_, i) => i !== 2))
  })

  it('go with their chapter when you tick or untick it, and leave the other chapters alone', () => {
    const elsewhere = steps[3].items[5].lessons[0].id
    const m = { watched: ticked(), lessons: ticked(ids[0], elsewhere) }
    expect(markChapter(m, item, true)).toEqual({ watched: ticked(item.id), lessons: ticked(elsewhere) })
    expect(markChapter(m, item, false)).toEqual({ watched: ticked(), lessons: ticked(elsewhere) })
  })

  it('do not move the count of the path until the chapter is done', () => {
    expect(bootdevSummary(stateOf([], { lessons: ticked(...ids.slice(1)) }))).toMatchObject({ done: 0 })
  })

  it('are kept, and put right when they come back: all of them make the chapter', () => {
    const some = stateOf([idsOf(1)[0]], { lessons: ticked(ids[0], ids[1]), path: 'devops' })
    expect(parseState(serializeState(some))).toEqual(some)
    expect(parseState({ watched: ids })).toEqual(stateOf([item.id]))
    expect(parseState({ watched: [item.id, ids[0]] })).toEqual(stateOf([item.id]))
    expect(parseState({ watched: [`${item.id}/nope`], path: 'nope' })).toEqual(stateOf([]))
  })
})

describe('a tab still open on the older page', () => {
  // it knows the first 195 ids and saves nothing else
  const known = new Set(firstIds)
  const old = (raw: unknown) => ({ watched: (raw as { watched: string[] }).watched.filter((id) => known.has(id)) })
  const lesson = steps[3].items[4].lessons[0].id
  const mine = { watched: [firstIds[0], extras[0], lesson], path: 'devops' }

  it('ticks something: the other device keeps its new ticks and its path, and gets the tick', () => {
    const cloud = { watched: [...old(mine).watched, firstIds[1]] }
    const r = reconcile(STORAGE_KEY, mine, mine, cloud)
    const merged = r.merged as { watched: string[]; path: string }
    expect([...merged.watched].sort()).toEqual([...mine.watched, firstIds[1]].sort())
    expect(merged.path).toBe('devops')
    expect(r.send, 'and the account gets them back').toBeDefined()
  })

  it('unticks something it knows: that stays unticked', () => {
    const merged = reconcile(STORAGE_KEY, mine, mine, { watched: [] }).merged as { watched: string[] }
    expect([...merged.watched].sort()).toEqual([extras[0], lesson].sort())
  })

  it('in this same browser: what it left out here comes back', () => {
    const merged = reconcile(STORAGE_KEY, mine, old(mine), mine).merged as { watched: string[]; path: string }
    expect([...merged.watched].sort()).toEqual([...mine.watched].sort())
    expect(merged.path).toBe('devops')
  })

  it('a real untick on the new page is still an untick', () => {
    const merged = reconcile(STORAGE_KEY, mine, mine, { ...mine, watched: [firstIds[0]] }).merged
    expect(merged).toEqual({ watched: [firstIds[0]], path: 'devops' })
  })

  it('a first visit to the new page changes nothing in the account', () => {
    const before = { watched: firstIds.slice(0, 20) }
    const r = reconcile(STORAGE_KEY, before, before, before)
    expect([r.send, r.setLocal]).toEqual([undefined, undefined])
    expect(SYNCED[STORAGE_KEY].hasTicks(r.merged)).toBe(true)
  })
})

describe('two devices that both changed a chapter', () => {
  const item = Object.values(path.byId)
    .map(({ step, index }) => step.items[index])
    .find((i) => i.lessons.length === 4)!
  const ids = item.lessons.map((l) => l.id)
  /** The lessons in a number: its first bit is the first lesson */
  const some = (bits: number) => ids.filter((_, i) => bits & (1 << i))
  const saved = (bits: number) => serializeState(parseState({ watched: some(bits), path: 'go' }))
  const back = (raw: unknown) => {
    const m = parseState(raw)
    return ids.reduce((n, id, i) => n + (m.watched.has(item.id) || m.lessons.has(id) ? 1 << i : 0), 0)
  }

  it('every lesson ends as the device that changed it left it, in all 4096 cases', () => {
    const wrong = []
    for (let base = 0; base < 16; base++)
      for (let a = 0; a < 16; a++)
        for (let b = 0; b < 16; b++) {
          const merged = mergeStored(saved(base), saved(a), saved(b))
          // a lesson one of them changed is changed; the others are as they were
          if (back(merged) !== (base ^ ((base ^ a) | (base ^ b)))) wrong.push([base, a, b])
          // and it is saved the short way: a whole chapter as the chapter
          if (merged.watched.join() !== serializeState(parseState(merged)).watched.join())
            wrong.push(['long', base, a, b])
        }
    expect(wrong).toEqual([])
  })
})

describe('the path you follow, on two devices', () => {
  const at = (p: string) => ({ watched: [], path: p }) as BootdevStored
  it.each([
    // agreed before, here, in the account, the result
    ['', 'go', 'devops', 'devops'],
    ['', 'devops', 'go', 'devops'],
    [undefined, 'go', 'data', 'data'],
    [undefined, 'data', 'go', 'data'],
    [undefined, 'data', '', 'data'],
    [undefined, 'data', 'devops', 'devops'],
    ['devops', 'go', 'devops', 'go'],
    ['devops', 'devops', 'go', 'go'],
  ])('agreed on %j, %j here and %j in the account: %j', (base, here, there, result) => {
    expect(mergeStored(base === undefined ? undefined : at(base), at(here), at(there)).path).toBe(result)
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
    expect(stages.flatMap((s) => stepsOf(path, s))).toEqual(steps)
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
    expect(serializeState(parseState({ watched: [idsOf(1)[0], 'nope', 3, null] }))).toEqual({
      watched: [idsOf(1)[0]],
      path: 'go',
    })
    for (const bad of [null, 1, 'x', [], {}, { watched: 'x' }]) expect(parseState(bad).watched.size).toBe(0)
  })

  it('comes back the same from a file', () => {
    const lesson = steps[3].items[4].lessons[0].id
    const state = stateOf([idsOf(1)[0], extras[0]], { lessons: ticked(lesson), path: 'typescript' })
    const file = ticksFileOf(state, '2026-12-23')
    expect(file.name).toBe('bootdev-log-ticks-2026-12-23.json')
    expect(readFile(file.name, file.text)).toMatchObject({ ok: true, count: 3, state })
    expect(readFile('x.json', 'not json')).toMatchObject({ ok: false })
  })

  it('makes the home page card', () => {
    expect(bootdevSummary(stateOf(idsOf(1)))).toEqual({
      title: 'the Backend path with Python and Go',
      next: 'Learn Linux, chapter 1: The Command Line',
      done: 15,
      total: 195,
    })
    expect(bootdevSummary(stateOf(all))).toMatchObject({ next: null, done: 195 })
  })
})
