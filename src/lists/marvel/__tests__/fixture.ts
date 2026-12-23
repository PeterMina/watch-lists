// A tiny made-up Marvel list for the logic tests: real names, but only a few titles, chosen to hit
// every rule (a title before the MCU, a phase-1 short that came out during phase 2, a show with two
// seasons and one with one, a title left out of the timeline, a title that isn't out yet).

import { buildList, type GroupId, type Kind, type RawList, type RawTitle } from '../model'

const T = (
  id: string,
  title: string,
  kind: Kind,
  group: GroupId,
  phase: number | null,
  released: string,
  minutes: number | null,
  timeline: number | null,
  season: number | null = null,
  episodes: number | null = null,
): RawTitle => ({ id, title, season, kind, group, phase, released, minutes, episodes, timeline, where: 'Disney+' })

export const rawFixture: RawList = {
  source: 'test',
  timeline: { title: 'Test timeline', date: '2026-01-01', url: 'https://example.com/timeline' },
  storySections: [
    { from: 'cap', title: 'The past', blurb: 'Before Tony Stark.' },
    { from: 'iron-man', title: 'Iron Man on', blurb: 'From Iron Man.' },
  ],
  phases: [
    { phase: 1, blurb: 'Phase one blurb.' },
    { phase: 2, blurb: 'Phase two blurb.' },
  ],
  titles: [
    T('iron-man', 'Iron Man', 'movie', 'studios-movie', 1, '2008-05-02', 126, 3),
    T('x-men', 'X-Men', 'movie', 'fox-xmen', null, '2000-07-14', 104, null),
    T('hulk', 'The Incredible Hulk', 'movie', 'studios-movie', 1, '2008-06-13', 112, 4),
    T('consultant', 'The Consultant', 'short', 'one-shot', 1, '2011-09-13', 4, 5),
    T('cap', 'Captain America: The First Avenger', 'movie', 'studios-movie', 1, '2011-07-22', 124, 1),
    T('late-short', 'A Late Short', 'short', 'one-shot', 1, '2014-01-01', 10, 2),
    T('iron-man-3', 'Iron Man 3', 'movie', 'studios-movie', 2, '2013-05-03', 130, 6),
    T('loki-s1', 'Loki', 'season', 'studios-series', 2, '2013-06-01', null, 7, 1, 6),
    T('loki-s2', 'Loki', 'season', 'studios-series', 2, '2013-07-01', 300, 8, 2, 6),
    T('wanda', 'WandaVision', 'season', 'studios-series', 2, '2013-08-01', 350, null, 1, 9),
    T('daredevil-s1', 'Daredevil', 'season', 'netflix', null, '2015-04-10', null, null, 1, 13),
    T('secret-wars', 'Avengers: Secret Wars', 'movie', 'studios-movie', 2, '2027-12-17', null, null),
  ],
}

export const TODAY = '2026-12-23'
export const fixture = buildList(rawFixture, TODAY)
