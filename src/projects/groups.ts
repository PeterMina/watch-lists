import type { Shown } from './shown'

export interface ProjectGroup {
  name: string
  projects: Shown[]
  /** Only I see it */
  mine: boolean
}

/** For my own projects whose cards name no group */
const REST = 'My other projects'

const inGroups = (projects: Shown[], mine: boolean): ProjectGroup[] => {
  const nameOf = (p: Shown) => p.group ?? REST
  return [...new Set(projects.map(nameOf))].map((name) => ({
    name,
    projects: projects.filter((p) => nameOf(p) === name),
    mine,
  }))
}

/** The projects everyone sees come first, then mine. Each group stands where its first project does. */
export const projectGroups = ({ open, mine }: { open: Shown[]; mine: Shown[] }): ProjectGroup[] => [
  ...inGroups(open, false),
  ...inGroups(mine, true),
]
