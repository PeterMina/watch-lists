import { describe, expect, it } from 'vitest'
import { dayName, parseStory, picturesOf, skyline } from '../model'
import { dataOf, pictureId, shed, shedCard, site } from './sample'

describe('a story from the account', () => {
  it('comes back as it was saved', () => {
    expect(parseStory('shed', dataOf(shed))).toEqual(shed)
    expect(parseStory('site', dataOf(site))).toEqual(site)
  })

  it('is not taken when something in it is broken', () => {
    const [one] = site.episodes
    for (const raw of [
      null,
      'text',
      {},
      { episodes: [] },
      { episodes: 'all' },
      { episodes: [{ ...one, title: 1 }] },
      { episodes: [{ ...one, title: ' ' }] },
      { episodes: [{ ...one, html: undefined }] },
      { episodes: [{ ...one, day: '2 December' }] },
      { episodes: [{ ...one, day: '2026-02-31' }] },
    ])
      expect(parseStory('site', raw), JSON.stringify(raw)).toBeNull()
    expect(parseStory('The Shed', dataOf(shed))).toBeNull()
  })

  it('has a card whose colours, letters and places are only what a card may have', () => {
    for (const wrong of [
      { name: '' },
      { color: 'red;background:url(//x)' },
      { bg: '#12' },
      { font: 'Comic Sans' },
      { size: '40px' },
      { size: 400 },
      { at: 'url(x)' },
      { fit: '1px;color:red' },
      { picture: '../secret.png' },
      { order: 'first' },
      { shape: 'round' },
      { group: '' },
      { group: 7 },
      { group: 'A name that is much too long to stand over a group' },
    ])
      expect(parseStory('shed', { ...dataOf(shed), card: { ...shedCard, ...wrong } }), JSON.stringify(wrong)).toBeNull()
    const extra = { fit: '52%', pictureBg: '#112233', shape: 'tall' as const, group: 'In the garden' }
    expect(parseStory('shed', { ...dataOf(shed), card: { ...shedCard, ...extra } })?.card).toEqual({
      ...shedCard,
      ...extra,
    })
  })

  it('knows its pictures: the ones in the text, and the one on its card', () => {
    expect(picturesOf(shed).sort()).toEqual([1, 2, 3].map(pictureId))
    expect(picturesOf(site)).toEqual([pictureId(4)])
  })
})

describe('the skyline', () => {
  it('has a block for each episode, on its day, and one or two empty days keep their place', () => {
    const days = (s: typeof shed) => ({ id: s.id, days: s.episodes.map((e) => e.day) })
    expect(skyline([days(site), days(shed)])).toEqual([
      {
        quiet: 0,
        days: [
          { day: '2026-12-01', blocks: [{ id: 'site', n: 1 }] },
          {
            day: '2026-12-02',
            blocks: [
              { id: 'site', n: 2 },
              { id: 'site', n: 3 },
              { id: 'shed', n: 1 },
            ],
          },
          { day: '2026-12-03', blocks: [] },
          { day: '2026-12-04', blocks: [] },
          { day: '2026-12-05', blocks: [{ id: 'shed', n: 2 }] },
        ],
      },
    ])
    expect(skyline([])).toEqual([])
  })

  it('folds three empty days or more: a new stretch begins, and it knows how many there were', () => {
    const got = skyline([{ id: 'a', days: ['2026-12-12', '2026-12-01', '2026-12-05', '2026-12-08'] }])
    expect(got.map((s) => [s.quiet, s.days.map((d) => d.day.slice(8)).join(' ')])).toEqual([
      [0, '01'],
      [3, '05 06 07 08'],
      [3, '12'],
    ])
  })

  it('goes over the end of a month and a year, also when it folds', () => {
    const got = skyline([{ id: 'a', days: ['2027-01-02', '2026-12-30', '2026-11-28'] }])
    expect(got.map((s) => s.quiet)).toEqual([0, 31])
    expect(got[1].days.map((d) => d.day)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
  })

  it('says a day in words', () => {
    expect(dayName('2026-11-30')).toBe('30 November')
    expect(dayName('2026-12-01')).toBe('1 December')
  })
})
