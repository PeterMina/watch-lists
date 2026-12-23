import { describe, expect, it, vi } from 'vitest'
import { englishList } from '../../lists/english/state'
import { LIST_KEYS, SYNCED } from '../lists'
import { reconcile } from '../plan'

// Marvel Pace hides titles that aren't out yet, so fix today's date before the list is built.
vi.hoisted(() => vi.setSystemTime(new Date('2026-12-23T12:00:00')))

const CONAN = 'conan-pace-v1'
const MARVEL = 'marvel-pace-v1'
const ENGLISH = 'english-lessons-v1'
const lessonsOf = (name: string) => englishList.groups.find((g) => g.name === name)!.lessons.map((l) => l.id)
const conan = (...eps: number[]) => ({ watched: Object.fromEntries(eps.map((e) => [String(e), true])) })
const ticks = (v: unknown) => Object.keys((v as { watched: object }).watched)
const marvel = (...ids: string[]) => ({ watched: ids })
// two lessons from Kung Fu Panda and one from Luca
const [PO, SHIFU, LUCA] = [...lessonsOf('Kung Fu Panda').slice(0, 2), lessonsOf('Luca')[0]]
const english = (watched: string[], last = watched[watched.length - 1] ?? '') => ({ watched, last })

describe('the first sign-in on a device (nothing in common yet)', () => {
  it("an empty device takes the account's ticks and sends nothing", () => {
    const step = reconcile(CONAN, undefined, null, conan(1, 2))
    expect(ticks(step.setLocal)).toEqual(['1', '2'])
    expect(step.send).toBeUndefined()
  })

  it("a new account takes this device's ticks", () => {
    const step = reconcile(CONAN, undefined, conan(1), undefined)
    expect(ticks(step.send)).toEqual(['1'])
    expect(step.setLocal).toBeUndefined()
  })

  it('different ticks on both sides keep every tick from both', () => {
    const step = reconcile(CONAN, undefined, conan(1, 2), conan(4, 5))
    expect(ticks(step.setLocal)).toEqual(['1', '2', '4', '5'])
    expect(ticks(step.send)).toEqual(['1', '2', '4', '5'])
  })

  it('same ticks do nothing, even with unknown ids or a different order', () => {
    const step = reconcile(MARVEL, undefined, marvel('iron-man', 'the-incredible-hulk'), {
      watched: ['the-incredible-hulk', 'iron-man', 'not-a-title'],
    })
    expect(step.setLocal).toBeUndefined()
    expect(step.send).toBeUndefined()
  })
})

describe('a device that synced before', () => {
  it('only this device changed: send it', () => {
    const step = reconcile(CONAN, conan(1), conan(1, 2), conan(1))
    expect(ticks(step.send)).toEqual(['1', '2'])
    expect(step.setLocal).toBeUndefined()
  })

  it('only the account changed: take it', () => {
    const step = reconcile(CONAN, conan(1), conan(1), conan(1, 2))
    expect(ticks(step.setLocal)).toEqual(['1', '2'])
    expect(step.send).toBeUndefined()
  })

  it('a stale phone with unsent ticks keeps the newer ticks from the account', () => {
    // last agreed 1,2; the phone ticked 7 offline; the Mac ticked 4 and 5 since
    const step = reconcile(CONAN, conan(1, 2), conan(1, 2, 7), conan(1, 2, 4, 5))
    expect(ticks(step.setLocal)).toEqual(['1', '2', '4', '5', '7'])
    expect(ticks(step.send)).toEqual(['1', '2', '4', '5', '7'])
  })

  it('an untick on one side stays unticked', () => {
    // last agreed 1,2,4; the phone unticked 2; the Mac ticked 5
    const step = reconcile(CONAN, conan(1, 2, 4), conan(1, 4), conan(1, 2, 4, 5))
    expect(ticks(step.send)).toEqual(['1', '4', '5'])
  })

  it('a switch changed here wins, a switch changed there comes over', () => {
    const base = { watched: [], order: 'release', switches: ['movies', 'shows'] }
    const here = { watched: ['iron-man'], order: 'story', switches: ['movies', 'shows'] }
    const there = { watched: [], order: 'release', switches: ['movies'] }
    expect(reconcile(MARVEL, base, here, there).send).toMatchObject({ order: 'story', switches: ['movies'] })
  })
})

describe('settings (not ticks)', () => {
  it("first sign-in: the account's settings win, ticks from both sides stay", () => {
    const here = { watched: ['iron-man'], order: 'story', switches: ['movies', 'shows', 'xmen'] }
    const there = { watched: ['thor'], order: 'release', switches: ['movies'] }
    expect(reconcile(MARVEL, undefined, here, there).send).toEqual({
      watched: ['iron-man', 'thor'],
      order: 'release',
      switches: ['movies'],
    })
  })

  it('both sides changed the same setting: this device wins', () => {
    const base = { watched: [], order: 'release', switches: ['movies', 'shows'] }
    const here = { watched: [], order: 'release', switches: ['movies', 'xmen'] }
    const there = { watched: [], order: 'release', switches: ['shows'] }
    expect(reconcile(MARVEL, base, here, there).send).toMatchObject({ switches: ['movies', 'xmen'] })
  })

  it('Conan: tags and "No movies" follow the side that changed them', () => {
    const base = { watched: {}, movies: 'story', tags: ['main', 'small', 'kid'] }
    const here = { watched: { '1': true }, movies: 'none', tags: ['main', 'small', 'kid'] }
    const there = { watched: {}, movies: 'story', tags: ['main'] }
    expect(reconcile(CONAN, base, here, there).send).toMatchObject({
      watched: { '1': true },
      movies: 'none',
      tags: ['main'],
    })
  })

  it('One Pace: switches follow the side that changed them', () => {
    const base = { watched: [], showTitles: false, showFiller: false, showFilms: false }
    const here = { watched: ['romance-dawn-01'], showTitles: true, showFiller: false, showFilms: false }
    const there = { watched: [], showTitles: false, showFiller: true, showFilms: false }
    expect(reconcile('onepace-log-v1', base, here, there).send).toEqual({
      watched: ['romance-dawn-01'],
      showTitles: true,
      showFiller: true,
      showFilms: false,
    })
  })
})

describe('English Log', () => {
  it('ticks from both sides stay, and an untick on either side stays unticked', () => {
    const step = reconcile(ENGLISH, english([PO]), english([PO, SHIFU]), english([LUCA]))
    expect((step.send as { watched: string[] }).watched.sort()).toEqual([SHIFU, LUCA].sort())
  })

  it('Next up follows the side that ticked something since', () => {
    const base = english([PO])
    expect(reconcile(ENGLISH, base, base, english([PO, LUCA])).setLocal).toMatchObject({ last: LUCA })
    expect(reconcile(ENGLISH, base, english([PO, SHIFU]), base).send).toMatchObject({ last: SHIFU })
  })

  it("first sign-in: the account's last lesson wins, unless it has none", () => {
    expect(reconcile(ENGLISH, undefined, english([PO]), english([LUCA])).send).toMatchObject({ last: LUCA })
    expect(reconcile(ENGLISH, undefined, english([PO]), english([])).send).toEqual(english([PO]))
  })

  it('cleared here stays cleared, and so does what Next up follows', () => {
    const base = english([PO, SHIFU])
    const step = reconcile(ENGLISH, base, english([]), base)
    expect(step.send).toEqual({ watched: [], last: '' })
    expect(step.setLocal).toBeUndefined()
  })

  it('keeps its ticks under a new name, away from the log you typed yourself', () => {
    expect(LIST_KEYS).toContain('english-lessons-v1')
    expect(LIST_KEYS).not.toContain('english-log-v1')
  })
})

describe('the four lists', () => {
  it("normalize drops ids the list doesn't know", () => {
    expect(SYNCED[MARVEL].normalize(marvel('iron-man', 'nope'))).toMatchObject({ watched: ['iron-man'] })
    expect(SYNCED['onepace-log-v1'].normalize({ watched: ['romance-dawn-01', 'x'] })).toMatchObject({
      watched: ['romance-dawn-01'],
    })
  })
})
