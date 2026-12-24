import { describe, expect, it } from 'vitest'
import {
  addVideo,
  cleanLessons,
  extrasText,
  lamps,
  nextLesson,
  progress,
  rows,
  takeVideoBack,
  type CourseLessons,
} from '../model'
import { sample } from './sample'

const lessons = cleanLessons(sample)
const stage = lessons.stage as CourseLessons
const next = (...watched: string[]) => nextLesson(stage, new Set(watched))?.lesson.id
const all = stage.parts.flatMap((p) => p.lessons.map((l) => l.id))

describe('the next lesson', () => {
  it('is the first one, then the one after it', () => {
    expect(next()).toBe('hi')
    expect(next('1.1', 'hi')).toBe('1.1.1')
    expect(nextLesson(stage, new Set(['hi']))?.part.title).toBe('Part 1')
  })

  it('jumps over a file to download', () => {
    expect(next('hi')).toBe('1.1')
  })

  it('leaves out the extras you moved past, but never a main lesson', () => {
    expect(next('hi', '1.1', '1.2')).toBe('1.2.1')
    expect(next('hi', '1.1', '1.1.1', '1.2', '1.2.1')).toBe('2.1')
    expect(next('hi', '1.2')).toBe('1.1')
    expect(next('hi', '2.1')).toBe('1.1')
  })

  it('goes back for what is left when every main lesson is done: extras first, then files', () => {
    expect(next('hi', '1.1', '1.2', '2.1')).toBe('1.1.1')
    expect(next(...all.filter((id) => id !== 'pdf'))).toBe('pdf')
    expect(next(...all)).toBeUndefined()
  })
})

describe('the next lesson, with extras at the end and a file between', () => {
  const lesson = (id: string, more: object = {}) => ({ id, title: id, ...more })
  const course = cleanLessons({
    stage: {
      parts: [
        {
          id: 'p',
          title: 'P',
          lessons: [
            lesson('a'),
            lesson('a1', { kind: 'qa' }),
            lesson('sheet', { file: true }),
            lesson('b'),
            lesson('b1', { kind: 'support' }),
          ],
        },
      ],
    },
  }).stage as CourseLessons
  const after = (...ids: string[]) => nextLesson(course, new Set(ids))?.lesson.id

  it('is the extra of the last lesson, before older ones I moved past', () => {
    expect(after('a', 'b')).toBe('b1')
    expect(after('a', 'b', 'b1')).toBe('a1')
  })

  it('does not move past an extra because a file is ticked', () => {
    expect(after('a', 'sheet')).toBe('a1')
  })
})

describe('the numbers', () => {
  it('count every lesson of a course, and only its own', () => {
    expect(progress(stage, new Set(['hi', '1.1', 'f1-1']))).toEqual({ done: 2, total: 8 })
    expect(progress(lessons.film as CourseLessons, new Set(['hi', 'f1-1']))).toEqual({ done: 1, total: 3 })
  })
})

it('has a lamp for each part: lit, the one I am in, and dark', () => {
  expect(lamps(stage, new Set(['hi']))).toEqual(['on', 'off', 'half', 'off'])
  expect(lamps(stage, new Set(all))).toEqual(['on', 'on', 'on', 'on'])
})

describe('the rows of a part', () => {
  it('keep each extra under its main lesson', () => {
    expect(rows(stage.parts[2]).map((r) => [r.lesson.id, r.extras.map((l) => l.id)])).toEqual([
      ['1.1', ['1.1.1', '1.1.2']],
      ['1.2', ['1.2.1']],
    ])
  })

  it('show an extra with nothing above it as its own row', () => {
    const part = { id: 'p', title: 'P', lessons: [{ id: 'q', title: 'Q', url: '', kind: 'qa' as const, file: false }] }
    expect(rows(part)).toEqual([{ lesson: part.lessons[0], extras: [] }])
  })

  it('say what the extras are', () => {
    const [support, qa] = stage.parts[2].lessons.slice(1, 3)
    expect(extrasText([support, qa, qa])).toBe('1 support video and 2 Q&A videos')
    expect(extrasText([support, support])).toBe('2 support videos')
    expect(extrasText([qa])).toBe('1 Q&A video')
  })
})

describe('lessons from a file or the account', () => {
  it('keep a good list as it is', () => {
    expect(stage.url).toBe('https://example.com/stage')
    expect(all).toEqual(['hi', 'pdf', '1.1', '1.1.1', '1.1.2', '1.2', '1.2.1', '2.1'])
    expect(stage.parts[0].lessons[0]).toEqual({
      id: 'hi',
      title: 'Welcome',
      url: 'https://example.com/stage/hi',
      kind: 'main',
      file: false,
    })
  })

  it('come out the same when they are cleaned again', () => {
    expect(cleanLessons(JSON.parse(JSON.stringify(lessons)))).toEqual(lessons)
  })

  it('never give a link that is not a normal web address', () => {
    for (const url of ['javascript:alert(1)', 'http://example.com', 'data:text/html,x', '//example.com', 7, null]) {
      const c = cleanLessons({
        stage: { url, parts: [{ id: 'a', title: 'A', lessons: [{ id: 'l', title: 'L', url }] }] },
      })
      expect(c.stage?.url).toBe('')
      expect(c.stage?.parts[0].lessons[0].url).toBe('')
    }
  })

  it('drop what is broken, and a lesson that is there twice', () => {
    const c = cleanLessons({
      other: sample.stage,
      film: { parts: 'no' },
      stage: {
        parts: [
          null,
          { id: 'empty', title: 'Empty', lessons: [] },
          {
            id: 'a',
            title: 'A',
            lessons: [{ id: 'l', title: 'L' }, { id: 'l', title: 'Again' }, { title: 'No id' }, 3],
          },
          { id: 'a', title: 'Same id', lessons: [{ id: 'm', title: 'M' }] },
        ],
      },
    })
    expect(Object.keys(c)).toEqual(['stage'])
    expect(c.stage?.parts.map((p) => [p.id, p.lessons.map((l) => l.title)])).toEqual([['a', ['L']]])
    for (const bad of [null, undefined, 'x', 4, [], { stage: null }]) expect(cleanLessons(bad)).toEqual({})
  })
})

it('a lesson whose id is too long to keep a tick for is left out', () => {
  const lessons = ['x'.repeat(100), 'y'.repeat(101)].map((id) => ({ id, title: id[0] }))
  expect(cleanLessons({ stage: { parts: [{ id: 'a', title: 'A', lessons }] } }).stage?.parts[0].lessons).toHaveLength(1)
})

describe('my first 100 videos', () => {
  const at = (n: number) => new Date(Date.UTC(2026, 11, 24, 12, 0, 0, n)).toISOString()

  it('adds one, and takes the last one back', () => {
    const two = addVideo(addVideo([], at(1)), at(2))
    expect(two).toEqual([at(1), at(2)])
    expect(takeVideoBack(two)).toEqual([at(1)])
    expect(takeVideoBack([])).toEqual([])
  })

  it('counts two in the same moment as two, and stops at 100', () => {
    const same = addVideo(addVideo([], at(1)), at(1))
    expect(new Set(same).size).toBe(2)
    let many: string[] = []
    for (let i = 0; i < 105; i++) many = addVideo(many, at(i))
    expect(many).toHaveLength(100)
  })
})
