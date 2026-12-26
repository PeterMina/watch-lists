import { useMemo, useState } from 'react'
import { Groups } from '../shared/Groups'
import { SiteTabs } from '../shared/SiteTabs'
import { usePageSetup } from '../shared/usePageSetup'
import { AccountBar } from '../sync/AccountBar'
import { LoadStories } from './LoadStories'
import type { Story } from './model'
import { projectGroups, type ProjectGroup } from './groups'
import { ProjectCard } from './ProjectCard'
import { ProjectPosters } from './ProjectPosters'
import { lengthOf, shownProjects } from './shown'
import { Skyline, type Over } from './Skyline'
import { storiesNote, useStories } from './useStories'
import './projects.css'

const NONE: Story[] = []

/** What I'm making, in groups. Anyone sees the open projects and a block for each step; the stories are only for me. */
export default function ProjectsPage() {
  usePageSetup("What I'm making", '#e3e7eb')
  const { mine, view } = useStories()
  const [over, setOver] = useState<Over | null>(null)
  const stories = view.state === 'here' ? view.stories : NONE
  const { shown, groups } = useMemo(() => {
    const all = shownProjects(stories)
    return { shown: [...all.open, ...all.mine], groups: projectGroups(all) }
  }, [stories])
  const lit = over && shown.some((p) => p.id === over.id) ? over : null // a project that went away lights nothing
  const note = storiesNote(view)
  const point = (id: string | null) => setOver(id ? { id } : null)
  const group = ({ name, projects, mine: only }: ProjectGroup) => ({
    span: 1,
    group: {
      id: `${only ? 'mine' : 'open'}-${name}`, // its own, so a new group before it changes nothing
      name,
      side: <p>{`${lengthOf(projects)}${only ? ', only you' : ''}`}</p>,
      posters: <ProjectPosters label={name} projects={projects} stories={mine} onOver={point} />,
      cards: (
        <div className="grid">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} stories={mine} onOver={(on) => point(on ? p.id : null)} />
          ))}
        </div>
      ),
    },
  })
  const all = groups.map(group)
  const rows = [all.slice(0, 2)]
  for (let i = 2; i < all.length; i += 3) rows.push(all.slice(i, i + 3))
  return (
    <div className="projects-page">
      <div className="wrap">
        <AccountBar />
        <SiteTabs current="projects" />
        <main>
          <header>
            <h1>What I'm making</h1>
            <p className="lede">Things I'm building, next to the things I'm watching and learning.</p>
            {note && (
              <p className="stories-note" role="status">
                {note}
              </p>
            )}
          </header>
          <Skyline projects={shown} over={lit} onOver={setOver} />
          <Groups rows={rows} />
        </main>
        <footer>
          {mine && <LoadStories stories={mine} />}
          <p>Made by Peter Mina in December 2026. Photos by Timo Volz, Rafael Garcin and Nadja Uzelac on Unsplash.</p>
        </footer>
      </div>
    </div>
  )
}
