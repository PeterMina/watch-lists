// The Marvel list: every title, and the two ways to walk through it.
// Release order groups titles by Marvel Studios phase. Story order follows Marvel's own official
// timeline. The facts (dates, running times, episodes, timeline places) are in data/, with sources.

export type Kind = 'movie' | 'season' | 'special' | 'short'

export type GroupId =
  | 'studios-movie'
  | 'studios-series'
  | 'studios-animated'
  | 'studios-special'
  | 'one-shot'
  | 'marvel-tv'
  | 'netflix'
  | 'fox-xmen'
  | 'sony-spider-man'
  | 'sony-ssu'
  | 'spider-verse'

/** The switches at the top of the page. Each one shows or hides some groups. */
export const SWITCHES = [
  { id: 'movies', label: 'Movies', groups: ['studios-movie'] },
  { id: 'shows', label: 'Shows', groups: ['studios-series'] },
  { id: 'animated', label: 'Animated', groups: ['studios-animated'] },
  { id: 'shorts', label: 'Short films and specials', groups: ['one-shot', 'studios-special'] },
  { id: 'tv', label: 'Marvel TV and Netflix', groups: ['marvel-tv', 'netflix'] },
  { id: 'xmen', label: 'X-Men (Fox)', groups: ['fox-xmen'] },
  { id: 'spider', label: 'Spider-Man (Sony)', groups: ['sony-spider-man', 'sony-ssu', 'spider-verse'] },
] as const satisfies readonly { id: string; label: string; groups: readonly GroupId[] }[]

export type SwitchId = (typeof SWITCHES)[number]['id']
export const SWITCH_ORDER: readonly SwitchId[] = SWITCHES.map((s) => s.id)
/** A first visit shows the Marvel Studios movies and shows: the main story. */
export const DEFAULT_SWITCHES: readonly SwitchId[] = ['movies', 'shows']
/** The first group of switches is Marvel Studios' own titles, the second is everyone else's. */
export const STUDIOS_SWITCHES: readonly SwitchId[] = ['movies', 'shows', 'animated', 'shorts']

export const isSwitchId = (v: unknown): v is SwitchId => SWITCH_ORDER.includes(v as SwitchId)

export function switchOf(group: GroupId): SwitchId {
  return SWITCHES.find((s) => (s.groups as readonly GroupId[]).includes(group))!.id
}

export type Order = 'release' | 'story'

/** One title as stored in the data file. */
export interface RawTitle {
  id: string
  title: string
  season: number | null
  kind: Kind
  group: GroupId
  phase: number | null
  released: string
  minutes: number | null
  episodes: number | null
  timeline: number | null
  where: string | null
  note?: string | null
}

export interface RawList {
  source: string
  timeline: { title: string; date: string; url: string }
  /** story-order sections: each starts at this title (in timeline order) */
  storySections: { from: string; title: string; blurb: string }[]
  phases: { phase: number; blurb: string }[]
  titles: RawTitle[]
}

export interface Title extends RawTitle {
  /** "Loki, season 2", or just "WandaVision" for a show with one season */
  name: string
  switch: SwitchId
  /** not out yet: shown with its date, but it can't be ticked and isn't counted */
  coming: boolean
}

export interface Section {
  id: string
  /** what the stop on the bar says: "1" or "Before" */
  stop: string
  title: string
  /** "The Infinity Saga, 2008 to 2012" */
  sub: string
  blurb: string
  items: Title[]
}

export interface MarvelList {
  titles: Title[]
  byId: Record<string, Title>
  release: Section[]
  story: Section[]
  timeline: RawList['timeline']
}

const PHASE_WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven']
const STUDIOS: readonly GroupId[] = [
  'studios-movie',
  'studios-series',
  'studios-animated',
  'studios-special',
  'one-shot',
]
const year = (iso: string) => Number(iso.slice(0, 4))
const byDate = (a: Title, b: Title) => a.released.localeCompare(b.released) || a.title.localeCompare(b.title)

export function buildList(raw: RawList, today: string): MarvelList {
  const seasons = new Map<string, number>()
  for (const t of raw.titles) if (t.season !== null) seasons.set(t.title, (seasons.get(t.title) ?? 0) + 1)

  const titles: Title[] = raw.titles.map((t) => ({
    ...t,
    note: t.note ?? null,
    name: t.season !== null && (seasons.get(t.title) ?? 0) > 1 ? `${t.title}, season ${t.season}` : t.title,
    switch: switchOf(t.group),
    coming: t.released > today,
  }))
  const byId = Object.fromEntries(titles.map((t) => [t.id, t]))

  // release order: a Marvel Studios title goes in its own phase; any other title goes in the phase
  // that was running when it came out, or before them all
  const phases = [...new Set(titles.filter((t) => t.phase !== null).map((t) => t.phase!))].sort((a, b) => a - b)
  const starts = phases.map(
    (ph) =>
      titles
        .filter((t) => t.phase === ph && STUDIOS.includes(t.group))
        .map((t) => t.released)
        .sort()[0],
  )
  const phaseOf = (t: Title) => {
    if (t.phase !== null) return t.phase
    let p = 0
    starts.forEach((s, i) => {
      if (t.released >= s) p = phases[i]
    })
    return p
  }
  const release: Section[] = []
  const before = titles.filter((t) => phaseOf(t) === 0).sort(byDate)
  if (before.length) {
    release.push({
      id: 'before',
      stop: 'Before',
      title: 'Before the MCU',
      sub: `Other studios, ${year(before[0].released)} to ${year(before[before.length - 1].released)}`,
      blurb: 'Marvel movies made by other studios before Iron Man started the Marvel Cinematic Universe.',
      items: before,
    })
  }
  for (const ph of phases) {
    const items = titles.filter((t) => phaseOf(t) === ph).sort(byDate)
    const studios = items.filter((t) => STUDIOS.includes(t.group))
    const first = year(studios[0].released)
    const last = year(studios[studios.length - 1].released)
    release.push({
      id: `phase-${ph}`,
      stop: String(ph),
      title: `Phase ${PHASE_WORDS[ph]}`,
      sub: `${ph <= 3 ? 'The Infinity Saga' : 'The Multiverse Saga'}, ${first === last ? first : `${first} to ${last}`}`,
      blurb: raw.phases.find((p) => p.phase === ph)?.blurb ?? '',
      items,
    })
  }

  // story order: Marvel's timeline, cut where each section starts; titles left out of the timeline
  // come last, in release order
  const inTimeline = titles.filter((t) => t.timeline !== null).sort((a, b) => a.timeline! - b.timeline!)
  const story: Section[] = []
  raw.storySections.forEach((s, i) => {
    const from = inTimeline.findIndex((t) => t.id === s.from)
    const to =
      i + 1 < raw.storySections.length
        ? inTimeline.findIndex((t) => t.id === raw.storySections[i + 1].from)
        : inTimeline.length
    if (from < 0 || to < 0 || to < from) throw new Error(`story section "${s.title}" doesn't fit the timeline`)
    story.push({
      id: `part-${i + 1}`,
      stop: String(i + 1),
      title: s.title,
      sub: '',
      blurb: s.blurb,
      items: inTimeline.slice(from, to),
    })
  })
  const outside = titles.filter((t) => t.timeline === null).sort(byDate)
  if (outside.length) {
    story.push({
      id: `part-${story.length + 1}`,
      stop: String(story.length + 1),
      title: "Not in Marvel's timeline",
      sub: '',
      blurb: "Marvel's official timeline leaves these out, so they come last, in the order they came out.",
      items: outside,
    })
  }

  return { titles, byId, release, story, timeline: raw.timeline }
}
