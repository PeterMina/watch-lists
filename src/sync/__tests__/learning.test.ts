// The three learning lists and النهاردة, on two devices with one account.

import { describe, expect, it } from 'vitest'
import { bootdevPath } from '../../lists/bootdev/state'
import { brilliantList } from '../../lists/brilliant/state'
import { deepstashList } from '../../lists/deepstash/state'
import { SYNCED, type ListKey } from '../lists'
import { reconcile, sameList } from '../plan'

const BOOT = 'bootdev-log-v1'
const BRI = 'brilliant-log-v1'
const DEEP = 'deepstash-log-v1'
const DAY = 'elnaharda-v1'
const BIBLE = 'holy-bible-v1'
const chapters = Object.keys(bootdevPath.byId)
const courses = [...brilliantList.courses]
const books = deepstashList.books.map((b) => b.id)
const shelf = (s: object) => ({ finished: [], reading: [], last: '', added: [], ...s })

/** Both devices changed the same agreed list. One syncs, then the other, then the first hears about it. */
function sync(key: ListKey, base: unknown, one: unknown, two: unknown) {
  const start = base === undefined ? undefined : SYNCED[key].normalize(base)
  const first = reconcile(key, start, one, start)
  const cloud = first.send ?? first.merged
  const second = reconcile(key, start, two, cloud)
  const after = second.send ?? cloud
  const back = reconcile(key, first.merged, first.setLocal ?? one, after)
  expect(back.send, 'the first device has nothing more to say').toBeUndefined()
  expect(sameList(key, back.merged, second.merged), 'both devices hold the same').toBe(true)
  const again = reconcile(key, second.merged, second.merged, after)
  expect([again.send, again.setLocal], 'and it stays quiet').toEqual([undefined, undefined])
  return back.merged
}

describe('Boot.dev Log on two devices', () => {
  it('keeps the ticks of both, and an untick stays', () => {
    const [a, b, c] = chapters
    const m = sync(BOOT, { watched: [a] }, { watched: [a, b] }, { watched: [c] }) as { watched: string[] }
    expect([...m.watched].sort()).toEqual([b, c].sort())
  })

  it('keeps the ticks of the courses beside the path', () => {
    const [on] = chapters
    const beside = 'learn-c/pointers'
    const m = sync(BOOT, { watched: [on] }, { watched: [on, beside] }, { watched: [on] }) as { watched: string[] }
    expect([...m.watched].sort()).toEqual([on, beside].sort())
  })
})

describe('النهاردة on two devices', () => {
  it('keeps the days of both, and an untick stays', () => {
    const m = sync(DAY, { watched: ['4-14'] }, { watched: ['4-14', '4-15'] }, { watched: ['easter'] })
    expect([...(m as { watched: string[] }).watched].sort()).toEqual(['4-15', 'easter'])
  })
})

describe('الكتاب المقدس on two devices', () => {
  it('keeps the chapters of both, an untick stays, and one book to go on with', () => {
    const m = sync(
      BIBLE,
      { watched: ['37-1'], last: '37' },
      { watched: ['37-1', '50-1'], last: '50' },
      { watched: ['37-2'], last: '37' },
    )
    expect(m).toMatchObject({ last: '50' })
    expect([...(m as { watched: string[] }).watched].sort()).toEqual(['37-2', '50-1'])
  })
})

describe('Brilliant Log on two devices', () => {
  it('keeps the courses of both, and one path to go on with', () => {
    const [a, b] = courses
    const m = sync(BRI, { watched: [], last: '' }, { watched: [a], last: 'python' }, { watched: [b], last: 'science' })
    expect(m).toMatchObject({ last: 'science' })
    expect([...(m as { watched: string[] }).watched].sort()).toEqual([a, b].sort())
  })
})

describe('Deepstash Log on two devices', () => {
  const [a, b, c] = books

  it('keeps books added and finished on both', () => {
    const m = sync(
      DEEP,
      shelf({ reading: [a], last: a }),
      shelf({ finished: [a], added: ['Dune'] }),
      shelf({ reading: [a, b], last: b, added: ['Emma'] }),
    )
    expect(m).toMatchObject({ finished: [a], reading: [b], last: b })
    expect([...(m as { added: string[] }).added].sort()).toEqual(['Dune', 'Emma'])
  })

  it('one book finished here and started there is finished', () => {
    const m = sync(DEEP, shelf({}), shelf({ finished: [a] }), shelf({ reading: [a], last: a }))
    expect(m).toEqual(shelf({ finished: [a] }))
  })

  it('two spellings of one name become one book', () => {
    const m = sync(DEEP, shelf({}), shelf({ added: ['dune'] }), shelf({ added: ['Dune'], finished: ['my:dune'] }))
    expect(m).toEqual(shelf({ added: ['Dune'], finished: ['my:dune'] }))
  })

  it('a book taken away here is gone there too, even if it was being read', () => {
    const base = shelf({ added: ['Dune'] })
    const m = sync(DEEP, base, shelf({}), shelf({ added: ['Dune'], reading: ['my:dune', c], last: 'my:dune' }))
    expect(m).toEqual(shelf({ reading: [c], last: c }))
  })

  it('the first sign-in keeps everything from both sides', () => {
    const step = reconcile(DEEP, undefined, shelf({ reading: [a], last: a }), shelf({ finished: [b], added: ['Dune'] }))
    expect(step.merged).toEqual(shelf({ finished: [b], reading: [a], last: a, added: ['Dune'] }))
  })

  it('"Clear" has something to take away as soon as a book moved', () => {
    const { hasTicks, normalize } = SYNCED[DEEP]
    expect(hasTicks(normalize(null))).toBe(false)
    expect(hasTicks(normalize(shelf({ reading: [a] })))).toBe(true)
    expect(hasTicks(normalize(shelf({ added: ['Dune'] })))).toBe(true)
  })
})
