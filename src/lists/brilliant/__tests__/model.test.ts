import { describe, expect, it } from 'vitest'
import {
  countText,
  courseUrl,
  isFinished,
  nextCourse,
  sections,
  setTick,
  SUBJECTS,
  type BrilliantState,
} from '../model'
import {
  brilliantList as list,
  brilliantSummary,
  emptyState,
  parseState,
  readFile,
  serializeState,
  ticksFileOf,
} from '../state'

const path = (id: string) => list.paths.find((p) => p.id === id)!
const slugs = (id: string) => path(id).courses.map((c) => c.slug)
const state = (watched: string[], last = ''): BrilliantState => ({ watched: new Set(watched), last })
const names = (paths: { id: string }[]) => paths.map((p) => p.id)
/** Courses that are in more than one path. */
const twice = [...list.courses].filter((s) => list.paths.filter((p) => slugs(p.id).includes(s)).length > 1)

describe('the real list', () => {
  it('has 13 paths and 68 courses, some of them in two paths', () => {
    expect(list.paths).toHaveLength(13)
    expect(list.courses.size).toBe(68)
    expect(list.paths.reduce((n, p) => n + p.courses.length, 0)).toBe(72)
    expect(twice.length).toBeGreaterThan(0)
  })

  it('has a tab for every subject, and good links', () => {
    const tabs = SUBJECTS.map((s) => s.id)
    for (const p of list.paths) expect(tabs).toContain(p.subject)
    for (const s of list.courses) expect(courseUrl(s)).toMatch(/^https:\/\/brilliant\.org\/courses\/[a-z0-9-]+\/$/)
  })

  it('never has a course twice in one path', () => {
    for (const p of list.paths) expect(new Set(slugs(p.id)).size, p.id).toBe(p.courses.length)
  })
})

describe("what's next", () => {
  it('starts with the first path', () => {
    expect(nextCourse(list, emptyState)).toMatchObject({ path: { id: list.paths[0].id }, number: 1 })
  })

  it('stays with the path you ticked last', () => {
    const next = nextCourse(list, state([slugs('python')[0], slugs('science')[0]], 'python'))!
    expect(next).toMatchObject({ path: { id: 'python' }, number: 2, course: { slug: slugs('python')[1] } })
  })

  it('goes to another path you started when that one is finished', () => {
    const next = nextCourse(list, state([...slugs('python'), slugs('science')[0]], 'python'))!
    expect(next.path.id).not.toBe('python')
    expect(slugs(next.path.id).some((s) => s === slugs('science')[0] || slugs('python').includes(s))).toBe(true)
  })

  it('is nothing when every course is done', () => {
    expect(nextCourse(list, state([...list.courses], 'python'))).toBeNull()
  })
})

describe('where the paths stand', () => {
  it('all of a subject, before you start', () => {
    const s = sections(list, emptyState, 'Programming')
    expect(names(s.now)).toEqual([])
    expect(names(s.more)).toEqual(['computer-science', 'python', 'technology'])
    expect(names(s.finished)).toEqual([])
  })

  it('the one you ticked last is on top', () => {
    const s = sections(list, state([slugs('algebra')[0], slugs('science')[0]], 'science'), 'Math')
    expect(names(s.now)[0]).toBe('science')
    expect(names(s.now)).toContain('algebra')
    expect(names(s.more)).not.toContain('algebra')
  })

  it('a finished path moves to Finished', () => {
    const s = sections(list, state(slugs('algebra'), 'algebra'), 'Math')
    expect(names(s.finished)).toContain('algebra')
    expect(names(s.now)).not.toContain('algebra')
    expect(isFinished(path('algebra'), new Set(slugs('algebra')))).toBe(true)
  })

  it('every path is in one place only', () => {
    const st = state([...slugs('algebra'), slugs('python')[0]], 'python')
    const everywhere = SUBJECTS.flatMap((t) => names(sections(list, st, t.id).more))
    const { now, finished } = sections(list, st, 'Math')
    expect([...everywhere, ...names(now), ...names(finished)].sort()).toEqual(names(list.paths).sort())
  })
})

it('a tick makes its path the last one; an untick does not', () => {
  const on = setTick(emptyState, 'python', slugs('python')[0], true)
  expect(on).toEqual(state([slugs('python')[0]], 'python'))
  expect(setTick(on, 'science', slugs('python')[0], false)).toEqual(state([], 'python'))
})

it('counts in words', () => {
  expect(countText(path('python'), 0)).toBe('6 courses')
  expect(countText(path('python'), 2)).toBe('2 of 6 courses done')
})

describe('what is stored', () => {
  it('drops what it does not know, and survives anything broken', () => {
    const good = slugs('python')[0]
    expect(serializeState(parseState({ watched: [good, 'nope', 1], last: 'nope' }))).toEqual({
      watched: [good],
      last: '',
    })
    for (const bad of [null, 1, 'x', [], {}, { watched: 'x', last: 4 }]) expect(parseState(bad)).toEqual(emptyState)
  })

  it('comes back the same from a file', () => {
    const st = state([slugs('python')[0]], 'python')
    const file = ticksFileOf(st, '2026-12-23')
    expect(file.name).toBe('brilliant-log-ticks-2026-12-23.json')
    expect(readFile(file.name, file.text)).toMatchObject({ ok: true, count: 1, state: st })
  })

  it('makes the home page card', () => {
    const s = brilliantSummary(state(slugs('python').slice(0, 2), 'python'))
    expect(s).toMatchObject({ done: 2, total: 68, subject: 'Programming' })
    expect(s.next).toBe(`Python, ${path('python').courses[2].name}`)
    expect(s.faces).toEqual([true, true, false, false, false, false])
  })
})
