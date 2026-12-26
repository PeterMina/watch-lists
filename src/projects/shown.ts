import { plural } from '../shared/format'
import type { Episode, Look, Story } from './model'
import { OPEN_PROJECTS, type OpenProject } from './projects'

/** A project as the page shows it: one of the open ones, or one of mine from my account. */
export interface Shown extends Look {
  id: string
  name: string
  what: string
  /** The group it stands in. One of mine may have none. */
  group?: string
  link?: OpenProject['link']
  /** The address of an open project's picture */
  picture?: string
  /** A picture in my account */
  myPicture?: string
  /** Its story, when I'm signed in and it's in my account */
  episodes: Episode[]
  /** The day of each block */
  days: string[]
}

export function shownProjects(stories: Story[]): { open: Shown[]; mine: Shown[] } {
  const open = OPEN_PROJECTS.map(({ steps, ...p }) => {
    const episodes = stories.find((s) => s.id === p.id)?.episodes ?? []
    const counted = Object.entries(steps).flatMap(([day, n]) => Array<string>(n).fill(day))
    return { ...p, episodes, days: episodes.length ? episodes.map((e) => e.day) : counted }
  })
  const mine = stories
    .flatMap(({ id, card, episodes }) => (card && !open.some((p) => p.id === id) ? [{ id, card, episodes }] : []))
    .sort((a, b) => a.card.order - b.card.order)
    .map(({ id, card: { picture, ...card }, episodes }) => ({
      ...card,
      id,
      myPicture: picture,
      episodes,
      days: episodes.map((e) => e.day),
    }))
  return { open, mine }
}

/** The one with the newest step or episode first */
export const latestFirst = (projects: Shown[]) =>
  [...projects].sort((a, b) => (b.days.at(-1) ?? '').localeCompare(a.days.at(-1) ?? ''))

/** "26 episodes", or "26 steps" for who doesn't get the stories */
export const lengthOf = (projects: Shown[]) =>
  plural(
    projects.reduce((n, p) => n + p.days.length, 0),
    projects.some((p) => p.episodes.length) ? 'episode' : 'step',
  )
