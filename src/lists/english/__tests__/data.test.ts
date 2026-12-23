// Checks the real list, so a bad update can't slip in.

import { describe, expect, it } from 'vitest'
import { search } from '../model'
import { englishList } from '../state'
import { lessonMeta, resultText, tickLabel } from '../text'

const { groups } = englishList
const lessons = groups.flatMap((g) => g.lessons)
const named = (q: string) => search(englishList, 'all', q)

describe('the real list', () => {
  it('has 444 lessons in 217 groups, each once', () => {
    expect(groups).toHaveLength(217)
    expect(groups.filter((g) => g.kind === 'movie')).toHaveLength(148)
    expect(lessons).toHaveLength(444)
    expect(new Set(lessons.map((l) => l.id)).size).toBe(444)
    expect(new Set(groups.map((g) => g.id)).size).toBe(217)
  })

  it('has good video ids, lengths and months', () => {
    for (const l of lessons) {
      expect(l.id).toMatch(/^[\w-]{11}$/)
      expect(l.minutes).toBeGreaterThan(0)
      if (l.month) expect(l.month).toMatch(/^20(1[8-9]|2[0-6])-(0[1-9]|1[0-2])$/)
    }
  })

  it("links to the app only with RealLife's own short links", () => {
    const links = lessons.flatMap((l) => (l.app ? [l.app] : []))
    expect(links).toHaveLength(204)
    expect(links.filter((a) => !/^https:\/\/bit\.ly\/\w+$/.test(a))).toEqual([])
  })

  it('has no two rows that look the same in one group', () => {
    for (const g of groups) {
      const rows = g.lessons.map((l) => `${tickLabel(g, l)} / ${lessonMeta(l)}`)
      expect(new Set(rows).size, g.name).toBe(rows.length)
    }
  })

  it('has no rude words, even in the hidden search words', () => {
    expect(JSON.stringify(groups)).not.toMatch(/bitch|fuck|shit/i)
  })

  it('puts the movies and series with the most lessons first', () => {
    const counts = groups.map((g) => g.lessons.length)
    expect(counts).toEqual([...counts].sort((a, b) => b - a))
    expect(groups[0].name).toBe('Modern Family')
  })

  it('finds what people type', () => {
    const first = (q: string) => named(q).groups[0]?.name
    expect(first('spiderman')).toBe('Spider-Man')
    expect(first('wall e')).toBe('WALL-E')
    expect(first('walle')).toBe('WALL-E')
    expect(first('ironman')).toBe('Iron Man')
    expect(first('kungfu')).toBe('Kung Fu Panda')
    expect(first('wanda vision')).toBe('WandaVision')
    expect(first('strangerthings')).toBe('Stranger Things')
    expect(first('bug`s life')).toBe("A Bug's Life")
    expect(first('russell')).toBe('Up')
    expect(first('pokemon')).toBe('Pokémon')
    expect(first('k-pop')).toBe('KPop Demon Hunters')
    expect(first('pride and prejudice')).toBe('Pride & Prejudice')
    expect(first('harry potter')).toBe('Harry Potter')
    expect(named('toy story 3')).toMatchObject({ found: 'match' })
    expect(named('inside out 2')).toMatchObject({ found: 'match' })
  })

  it('has 12 from Marvel, and says there is no Captain Marvel lesson', () => {
    expect(named('marvel').groups).toHaveLength(12)
    const r = named('captain marvel')
    expect(r.found).toBe('close')
    expect(r.groups).toHaveLength(12)
    expect(resultText(r, 'all', 'captain marvel')).toMatch(/^No “captain marvel” lesson found/)
  })
})
