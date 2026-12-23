// The Conan list and every text on its rows, checked against the old page (golden.json).

import { describe, expect, it } from 'vitest'
import { readTicksFile } from '../../../shared/ticksFile'
import { arcRows, conanList, TAG_ORDER } from '../model'
import { parseState, readFileSettings, serializeState } from '../state'
import {
  caseInfo,
  casePills,
  entryInfo,
  entryNote,
  entryPills,
  entryTime,
  entryTitle,
  epTitle,
  filmLabel,
  filmName,
  gridEntries,
  hours,
  caseSlots,
  inDub,
  kindOf,
  markOf,
} from '../text'
import { getProgress } from '../progress'
import golden from './golden.json'

const list = conanList

describe('the list', () => {
  it('has the same size as the old page', () => {
    expect(list.arcs).toHaveLength(13)
    expect(list.arcs.flatMap((a) => a.cases)).toHaveLength(170)
    expect(list.films).toHaveLength(156)
    expect(list.keys.size).toBe(504)
  })

  it('has a different key for every episode and extra', () => {
    const all = [
      ...list.arcs.flatMap((a) => a.cases.flatMap((c) => c.eps.map(String))),
      ...list.films.map((f) => f.key),
    ]
    expect(new Set(all).size).toBe(all.length)
  })

  it('puts every episode and extra in the same order', () => {
    const p = getProgress(list, { watched: new Set(), movies: 'story', tags: TAG_ORDER })
    expect(p.next?.key).toBe(golden.order[0])
    const order = list.arcs.flatMap((_, i) =>
      arcRows(list, i).flatMap((r) => (r.kind === 'case' ? r.c.eps.map(String) : r.entry.items.map((f) => f.key))),
    )
    expect(order).toEqual(golden.order)
  })
})

describe('each row says the same as on the old page', () => {
  golden.staticRows.forEach((ga, i) => {
    it(`arc ${i + 1}, ${ga.title}`, () => {
      const a = list.arcs[i]
      expect(a.title).toBe(ga.title)
      expect(a.blurb).toBe(ga.blurb)
      const rows = arcRows(list, i).map((r) => {
        if (r.kind === 'case') {
          const c = r.c
          return {
            cls: 'case',
            tier: 'main',
            mark: `mark ${markOf(c)}`,
            markTitle: casePills(c)[0],
            h3: c.title,
            pills: casePills(c),
            info: caseInfo(c),
            dub: inDub(list, c) ? 'In the new English dub (Crunchyroll and Netflix)' : null,
            note: c.note || null,
            time: hours(caseSlots(c)),
            eps: c.eps.map((e, k) => ({
              text: String(e),
              aria: `Episode ${e}: ${epTitle(c, k)}. Mark as watched`,
              title: epTitle(c, k),
              ep: String(e),
              film: null,
              label: null,
            })),
          }
        }
        const e = r.entry
        return {
          cls: 'filmrow',
          tier: null,
          mark: 'mark movie',
          markTitle: kindOf(e.items[0]),
          h3: entryTitle(list, e),
          pills: entryPills(e),
          info: entryInfo(list, e),
          dub: null,
          note: entryNote(list, e) || null,
          time: entryTime(e),
          eps: e.items.map((x) => ({
            text: e.series ? String(x.n) : filmLabel(x),
            aria: `${filmName(x)}. Mark as watched`,
            title: x.title,
            ep: null,
            film: x.key,
            label: filmLabel(x),
          })),
        }
      })
      expect(rows).toEqual(ga.rows)
    })
  })
})

it('the movies and extras cards say the same as on the old page', () => {
  const cards = gridEntries(list).map((g) => ({
    cls: 'film story',
    h3: g.title,
    ps: [g.when, `In the list: ${g.arcText}${g.after}`],
    href: `#arc-${g.arc + 1}`,
  }))
  expect(cards).toEqual(golden.filmsGrid)
})

describe('saved state', () => {
  it("reads the old page's storage, dropping keys it doesn't know", () => {
    const s = parseState({
      watched: { 1: true, m1: true, 3: true, nope: true },
      filter: 'main',
      movies: 'all',
      tags: ['kid', 'main', 'x'],
    })
    expect([...s.watched]).toEqual(['1', 'm1'])
    expect(s.movies).toBe('story')
    expect(s.tags).toEqual(['main', 'kid'])
  })

  it('starts with every tag on and movies shown', () => {
    const s = parseState(null)
    expect(s.tags).toEqual(TAG_ORDER)
    expect(s.movies).toBe('story')
    expect(parseState({ watched: {}, movies: 'none' }).tags).toEqual(TAG_ORDER)
  })

  it('writes the same shape the old page wrote', () => {
    const s = parseState({ watched: { 2: true, m1: true }, movies: 'none', tags: ['main'] })
    expect(serializeState(s)).toEqual({
      watched: { 2: true, m1: true },
      filter: 'main',
      movies: 'none',
      tags: ['main'],
    })
  })

  it('loads a ticks file saved by the old page', () => {
    // the file the old page saved on 23 December 2026, plus a key it doesn't know and a number
    const file = {
      movies: 'none',
      page: 'Conan Pace',
      saved: '2026-12-23',
      tags: ['main', 'kid', 'police'],
      watched: ['1', '2', '128', '129', 'm1', 'nope', 4],
    }
    const r = readTicksFile(
      'conan-pace-ticks-2026-12-23.json',
      JSON.stringify(file),
      (k) => list.keys.has(k),
      readFileSettings,
    )
    expect(r).toEqual({
      ok: true,
      ids: ['1', '2', '128', '129', 'm1', '4'],
      switches: { movies: 'none', tags: ['main', 'kid', 'police'] },
      message:
        'Loaded 6 ticks from "conan-pace-ticks-2026-12-23.json", saved on 23 December 2026. 1 of them didn\'t match this list and was left out.',
    })
  })
})
