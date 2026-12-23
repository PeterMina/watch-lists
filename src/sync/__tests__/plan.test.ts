import { describe, expect, it, vi } from 'vitest'
import { SYNCED } from '../lists'
import { firstSync, resumeSync } from '../plan'

// Marvel Pace hides titles that aren't out yet, so fix today's date before the list is built.
vi.hoisted(() => vi.setSystemTime(new Date('2026-12-23T12:00:00')))

const conan = (...eps: number[]) => ({ watched: Object.fromEntries(eps.map((e) => [String(e), true])) })
const marvel = (...ids: string[]) => ({ watched: ids })
const english = (...names: string[]) => ({
  entries: names.map((name, i) => ({ id: `e${i}`, kind: 'movie', name, seasons: [1], watched: [] })),
})

describe('the first sign-in on a device', () => {
  it("an empty device takes the account's ticks and uploads nothing", () => {
    const plan = firstSync({}, { 'conan-pace-v1': conan(1, 2), 'marvel-pace-v1': marvel('iron-man') })
    expect(plan).toEqual({ upload: [], download: ['conan-pace-v1', 'marvel-pace-v1'], conflicts: [] })
  })

  it("a new account takes this device's ticks", () => {
    const plan = firstSync({ 'conan-pace-v1': conan(1), 'english-log-v1': english('Up') }, {})
    expect(plan).toEqual({ upload: ['conan-pace-v1', 'english-log-v1'], download: [], conflicts: [] })
  })

  it('a list with no ticks counts as empty, whatever its switches say', () => {
    const plan = firstSync(
      { 'marvel-pace-v1': { watched: [], order: 'story' } },
      { 'marvel-pace-v1': marvel('iron-man') },
    )
    expect(plan.download).toEqual(['marvel-pace-v1'])
  })

  it('different ticks on both sides are a conflict', () => {
    const plan = firstSync({ 'conan-pace-v1': conan(1, 2) }, { 'conan-pace-v1': conan(1, 2, 4) })
    expect(plan).toEqual({ upload: [], download: [], conflicts: ['conan-pace-v1'] })
  })

  it('same ticks do nothing, even with unknown ids or a different order', () => {
    const plan = firstSync(
      { 'marvel-pace-v1': marvel('iron-man', 'the-incredible-hulk') },
      { 'marvel-pace-v1': marvel('the-incredible-hulk', 'iron-man', 'not-a-title') },
    )
    expect(plan).toEqual({ upload: [], download: [], conflicts: [] })
  })
})

describe('coming back to a device that synced before', () => {
  it('resume uploads only dirty lists', () => {
    const plan = resumeSync(
      { 'conan-pace-v1': conan(1, 2), 'marvel-pace-v1': marvel('iron-man') },
      { 'conan-pace-v1': conan(1), 'marvel-pace-v1': marvel() },
      ['conan-pace-v1'],
    )
    expect(plan).toEqual({ upload: ['conan-pace-v1'], download: ['marvel-pace-v1'] })
  })

  it('resume downloads a list that changed elsewhere', () => {
    const plan = resumeSync({ 'conan-pace-v1': conan(1) }, { 'conan-pace-v1': conan(1, 2) }, [])
    expect(plan).toEqual({ upload: [], download: ['conan-pace-v1'] })
  })

  it("resume uploads ticks the account doesn't have at all", () => {
    const plan = resumeSync({ 'english-log-v1': english('Up') }, {}, [])
    expect(plan).toEqual({ upload: ['english-log-v1'], download: [] })
  })
})

describe('the four lists', () => {
  it("normalize drops ids the list doesn't know", () => {
    expect(SYNCED['marvel-pace-v1'].normalize(marvel('iron-man', 'nope'))).toMatchObject({ watched: ['iron-man'] })
    expect(SYNCED['onepace-log-v1'].normalize({ watched: ['romance-dawn-01', 'x'] })).toMatchObject({
      watched: ['romance-dawn-01'],
    })
  })

  it('counts ticks, or things in the English Log', () => {
    expect(SYNCED['conan-pace-v1'].countText(SYNCED['conan-pace-v1'].count(conan(1, 2, 4)))).toBe('3 ticks')
    expect(SYNCED['english-log-v1'].countText(SYNCED['english-log-v1'].count(english('Up')))).toBe('1 thing')
    expect(SYNCED['marvel-pace-v1'].count(undefined)).toBe(0)
  })

  it('makes the same file "Save my ticks to a file" makes', () => {
    const f = SYNCED['conan-pace-v1'].backupFile(conan(1, 2))
    expect(f.name).toBe('conan-pace-ticks-2026-12-23.json')
    expect(JSON.parse(f.text)).toMatchObject({ page: 'Conan Pace', watched: ['1', '2'] })
    expect(SYNCED['english-log-v1'].backupFile(english('Up')).name).toBe('english-log-2026-12-23.json')
  })
})
