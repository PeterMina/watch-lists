// Compares the TypeScript list with a snapshot taken from the old single-file page
// (golden.json, made on 23 Dec 2026 by running the old page in a browser).
// If these pass, the ids, order, totals and every text match the old page.

import { describe, expect, it } from 'vitest'
import { formatMinutes } from '../../../shared/format'
import { arcTotal, isOptional, itemLabel, onePaceList as list } from '../model'
import {
  HIDDEN_TITLE,
  getProgress,
  hereText,
  isFillerNameShown,
  isTitleShown,
  needleAngle,
  nextUpText,
  progressRest,
  summaryNext,
} from '../progress'
import {
  arcHeading,
  arcMetaLines,
  arcNotes,
  arcNumText,
  episodeBoxText,
  rowMeta,
  rowNumber,
  rowTags,
  stopLabel,
  stopText,
  stopTitle,
  tickLabel,
  upToArcLabel,
} from '../text'
import golden from './golden.json'

const { stat, states } = golden

describe('the list', () => {
  it('has the same items, in the same order, with the same ids', () => {
    expect(list.items.map((it) => it.id)).toEqual(stat.items)
    expect(list.all.map((it) => [it.id, it.kind, it.n, it.min, itemLabel(it), it.arc.slug])).toEqual(stat.all)
  })

  it('has the same totals', () => {
    expect(list.items.length).toBe(576)
    expect(list.totalMin).toBe(stat.total)
    expect(String(list.items.filter((x) => x.kind === 'part').length)).toBe(stat.countParts)
    expect(String(list.storyArcCount)).toBe(stat.countArcs)
  })

  it('has the same arc cards', () => {
    const mine = list.arcs.map((a) => {
      const box = a.items.some((x) => x.kind === 'ep') ? episodeBoxText(a) : null
      return {
        slug: a.slug,
        num: a.num,
        title: a.title,
        extra: a.extra,
        filler: !!a.filler,
        movies: !!a.movies,
        pos: a.pos ?? null,
        total: arcTotal(a),
        n: a.items.length,
        numText: arcNumText(a),
        // the snapshot's cards were read with everything ticked, so filler names were showing
        h2: a.filler ? a.title : arcHeading(a),
        meta: arcMetaLines(a),
        notes: arcNotes(a),
        gap: box ? [box.heading, ...(box.text ? [box.text] : [])] : [],
        stopText: stopText(a),
        stopTitle: stopTitle(a),
      }
    })
    const theirs = stat.arcs.map((a) => ({
      slug: a.slug,
      num: a.num,
      title: a.title,
      extra: a.extra,
      filler: a.filler,
      movies: a.movies,
      pos: a.pos,
      total: a.total,
      n: a.n,
      numText: a.numSvg ? '' : a.numText,
      h2: a.h2,
      meta: a.meta,
      notes: a.notes,
      gap: a.gap,
      stopText: a.stopText,
      stopTitle: a.stopTitle,
    }))
    expect(mine).toEqual(theirs)
  })

  it('has the same rows and episode buttons', () => {
    const rows = list.all
      .filter((it) => it.kind !== 'ep')
      .map((it) => ({
        id: it.id,
        pn: rowNumber(it),
        tags: rowTags(it),
        pm: rowMeta(it),
        pd: formatMinutes(it.min),
        aria: tickLabel(it),
      }))
    expect(rows).toEqual(stat.rows.map(({ id, pn, tags, pm, pd, aria }) => ({ id, pn, tags, pm, pd, aria })))
    const eps = list.all.filter((it) => it.kind === 'ep').map((it) => [it.id, String(it.n), tickLabel(it)])
    expect(eps).toEqual(stat.eps)
  })

  it('offers the same arcs in "I\'ve watched up to"', () => {
    expect(list.arcs.filter((a) => !isOptional(a)).map((a) => [a.slug, upToArcLabel(a)])).toEqual(stat.upArc)
  })
})

const titledRows = list.all.filter((it) => it.kind !== 'ep')

describe.each(states.map((s) => [s.name, s] as const))('with the "%s" ticks', (_name, s) => {
  const watched = new Set(s.ids)
  const switches = { showTitles: !!s.sw.t, showFiller: !!s.sw.f, showFilms: !!s.sw.m }
  const p = getProgress(list, watched)

  it('finds the same next item and progress line', () => {
    expect(p.next?.id ?? null).toBe(s.nextId)
    expect(`<b>${p.watchedCount} of ${list.items.length}</b>` + progressRest(list, p)).toBe(s.progressHtml)
    expect(nextUpText(p.next)).toEqual({ arc: s.nextArc, title: s.nextTitle, meta: s.nextMeta })
    expect(summaryNext(p.next)).toBe(s.summaryNext)
  })

  it('moves the needle and the bar the same way', () => {
    expect(needleAngle(list, p)).toBeCloseTo(parseFloat(s.needle.replace('rotate(', '')), 3)
    expect((100 * p.watchedCount) / list.items.length).toBeCloseTo(parseFloat(s.routeFill), 2)
  })

  it('says the same about the arcs', () => {
    const here = p.next?.arc ?? null
    const voyage = here
      ? `<b>${p.arcsDone} of ${p.arcsMain}</b> arcs done. ${hereText(here)}`
      : `<b>All ${p.arcsMain}</b> arcs done.`
    expect(voyage).toBe(s.voyageHtml)
    list.arcs.forEach((a, k) => {
      const w = a.items.filter((it) => watched.has(it.id)).length
      const t = a.items.length
      const [b, span, mini, , aria, hereFlag, doneArc] = s.counts[k].split('|')
      expect([b, span, aria, hereFlag, doneArc]).toEqual([
        `${w} of ${t}`,
        w === t ? 'done' : 'watched',
        stopLabel(a, w, t),
        a === here ? 'here' : '',
        w === t ? 'done-arc' : '',
      ])
      expect(parseFloat(mini)).toBeCloseTo((100 * w) / t, 3)
    })
  })

  it('hides and shows the same titles', () => {
    const shown = titledRows.map((it) => (isTitleShown(it, p, switches, watched) ? '1' : '0')).join('')
    expect(shown).toBe(s.titlesShown)
    for (const a of list.arcs.filter((x) => x.filler)) {
      const w = a.items.filter((it) => watched.has(it.id)).length
      expect(isFillerNameShown(a, p, switches, w) ? a.title : arcHeading(a)).toBe(
        s.fillerNames[a.slug as keyof typeof s.fillerNames],
      )
    }
    expect(HIDDEN_TITLE).toBe('Title hidden until you get here')
  })

  it('marks the same rows watched and next', () => {
    const rows = list.all.map((it) => (watched.has(it.id) ? 'W' : '-') + (it === p.next ? 'N' : '-')).join('')
    expect(rows).toBe(s.rows)
  })
})
