import { describe, expect, it } from 'vitest'
import type { Story } from '../model'
import { projectGroups } from '../groups'
import { latestFirst, lengthOf, shownProjects } from '../shown'
import { shed, shedCard, site } from './sample'

const groups = (...stories: Story[]) =>
  projectGroups(shownProjects(stories)).map((g) => [g.name, g.projects.map((p) => p.id), g.mine])
const mine = (id: string, order: number, group?: string): Story => ({
  ...shed,
  id,
  card: { ...shedCard, order, group },
})
const OPEN = [
  ['This site', ['site', 'conan', 'onepace'], false],
  ['Sport and games', ['volleyball', 'stepup', 'kholysthenics'], false],
  ['My name online', ['youtube', 'github'], false],
]

describe('the groups of the Projects page', () => {
  it('three for everyone', () => {
    expect(groups()).toEqual(OPEN)
    expect(groups(site)).toEqual(OPEN)
  })

  it('my own projects stand in the groups their cards name, in the order of the cards', () => {
    expect(groups(mine('c', 3, 'Kitchen'), mine('a', 1, 'In the garden'), mine('b', 2, 'Kitchen'))).toEqual([
      ...OPEN,
      ['In the garden', ['a'], true],
      ['Kitchen', ['b', 'c'], true],
    ])
  })

  it('a card that names no group: they stand together', () => {
    expect(groups(mine('b', 2), mine('a', 1), mine('c', 3, 'Kitchen'))).toEqual([
      ...OPEN,
      ['My other projects', ['a', 'b'], true],
      ['Kitchen', ['c'], true],
    ])
  })

  it('a group of mine with the name of an open one does not go in with it', () => {
    expect(groups(mine('a', 1, 'This site'))).toEqual([...OPEN, ['This site', ['a'], true]])
  })
})

describe('the projects of a group', () => {
  it('the one I worked on last is first, and on the same day they keep their order', () => {
    const { mine: own } = shownProjects([
      mine('a', 1),
      mine('b', 2),
      { ...mine('c', 3), episodes: shed.episodes.slice(0, 1) },
    ])
    expect(latestFirst([own[2], own[0], own[1]]).map((p) => p.id)).toEqual(['a', 'b', 'c'])
  })

  it('counts episodes, or steps for who has no stories', () => {
    expect(lengthOf(shownProjects([shed]).mine)).toBe('2 episodes')
    expect(lengthOf(shownProjects([]).open)).toBe('106 steps')
  })
})
