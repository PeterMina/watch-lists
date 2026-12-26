import { describe, expect, it } from 'vitest'
import { BOOKS, bookOf, CHECKED, GROUPS, isKnown, nextUp, seenIn, TOTAL, videoLink } from '../model'

const ids = (n: number) => bookOf(n).episodes.map((e) => e.id)
/** Every chapter that has a video, in the order of the page */
const chapters = (n: number) => bookOf(n).episodes.flatMap((e) => e.chapters)
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const next = (last: string, ...watched: string[]) => {
  const n = nextUp({ last, watched: new Set(watched) })
  return n && [n.book.n, n.episode.id]
}

describe('the list', () => {
  it('has the 73 books in the order of his videos, each in its group', () => {
    expect(BOOKS.map((b) => b.n)).toEqual(upTo(73))
    expect(new Set(BOOKS.map((b) => b.name)).size).toBe(73)
    expect([bookOf(37), bookOf(47), bookOf(73)].map((b) => b.name)).toEqual(['يونان', 'إنجيل متى', 'الرؤيا'])
    expect(GROUPS.map((g) => BOOKS.filter((b) => b.group === g).length)).toEqual([5, 14, 7, 18, 2, 5, 14, 7, 1])
  })

  it('gives every tick an id of its own that says its book and chapter', () => {
    const all = BOOKS.flatMap((b) => b.episodes.map((e) => e.id))
    expect(new Set(all).size).toBe(all.length)
    expect(all).toHaveLength(TOTAL)
    expect(ids(50).slice(0, 3)).toEqual(['50-1', '50-2', '50-3'])
    expect(isKnown('50-21')).toBe(true)
    for (const no of ['50-22', '50', '', 50, null, 'constructor']) expect(isKnown(no)).toBe(false)
  })

  it('has good videos: real ids, real lengths, and no video in two books', () => {
    const where = new Map<string, number>()
    for (const b of BOOKS)
      for (const e of b.episodes) {
        expect(e.videos.length, e.id).toBeGreaterThan(0)
        for (const v of e.videos) {
          expect(v.video).toMatch(/^[\w-]{11}$/)
          expect(v.seconds, v.video).toBeGreaterThan(60)
          expect(where.get(v.video) ?? b.n, v.video).toBe(b.n)
          where.set(v.video, b.n)
        }
      }
  })

  /** 1,189 chapters, and 146 in the books and parts that some Bibles leave out, with Psalm 151 */
  it('has a video for every chapter of the Bible', () => {
    for (const b of BOOKS)
      expect(
        chapters(b.n).filter((c) => c > 0),
        b.name,
      ).toEqual(upTo(b.chapters))
    expect(BOOKS.reduce((sum, b) => sum + b.chapters, 0)).toBe(1189 + 146)
  })

  it('says when it was read, and links to YouTube', () => {
    expect(CHECKED).toMatch(/^2026-12-2\d$/)
    expect(videoLink({ video: 'TwmWk72w1DM' })).toBe('https://www.youtube.com/watch?v=TwmWk72w1DM')
  })
})

describe('some books by hand', () => {
  it('John: 21 chapters, a video for each', () => {
    expect(chapters(50)).toEqual(upTo(21))
    expect(bookOf(50).episodes[0].videos).toEqual([{ video: '-6DDEaTTL5E', seconds: 1330 }])
    expect(bookOf(50).episodes[20].videos).toEqual([{ video: 'yCVRALz1yMA', seconds: 760 }])
  })

  it('Luke: chapter 1 is two videos under one tick', () => {
    expect(chapters(49)).toEqual(upTo(24))
    expect(bookOf(49).episodes[0].videos.map((v) => v.video)).toEqual(['7a7nCJoEdLc', '1IgrW-jpvTE'])
  })

  it('Job: a video about four chapters is one tick', () => {
    expect(chapters(20)).toEqual(upTo(42))
    expect(bookOf(20).episodes).toHaveLength(26)
    expect(bookOf(20).episodes[14]).toEqual({
      id: '20-25',
      chapters: [25, 26, 27, 28],
      videos: [{ video: '-aEcZqovlj0', seconds: 1911 }],
    })
  })

  it('Esther: a video holds the end of chapter 9 and the start of 10, so both chapters are one tick', () => {
    const last = bookOf(19).episodes[8]
    expect([last.id, last.chapters]).toEqual(['19-9', [9, 10]])
    expect(last.videos.map((v) => v.video)).toEqual(['gMdtdoMNSeo', '9CeGtNs6wMg', 'vYakxPaaWTw'])
  })

  it('Psalms: two that are not in his playlist are here too', () => {
    const video = (psalm: number) => bookOf(21).episodes[psalm - 1].videos[0].video
    expect([video(7), video(133)]).toEqual(['lRn6XDcO5bg', 'tf0zcmLbUcc'])
  })

  it('Acts starts with an introduction', () => {
    expect(ids(51).slice(0, 2)).toEqual(['51-0', '51-1'])
    expect(bookOf(51).episodes).toHaveLength(29)
  })
})

describe('what is next', () => {
  it('the first book, before any tick', () => {
    expect(next('')).toEqual([1, BOOKS[0].episodes[0].id])
  })

  it('the first chapter I have not seen of the book I am in', () => {
    expect(next('50', '50-1', '50-2', '50-3', '37-1')).toEqual([50, '50-4'])
    expect(next('50', '50-2', '50-3')).toEqual([50, '50-1'])
  })

  it('the next book that has something left, when I finish one', () => {
    expect(next('50', ...ids(50))).toEqual([51, '51-0'])
    expect(next('50', ...ids(50), ...ids(51))).toEqual([52, '52-1'])
  })

  it('goes round the end of the shelf, back to what is left', () => {
    const all = BOOKS.flatMap((b) => b.episodes.map((e) => e.id))
    expect(next('73', ...all.filter((id) => id !== '37-2'))).toEqual([37, '37-2'])
    expect(next('73', ...all)).toBeNull()
  })

  it('counts what I saw of a book', () => {
    expect(seenIn(bookOf(50), new Set(['50-1', '50-9', '5-1']))).toBe(2)
  })
})
