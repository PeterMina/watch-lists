import { useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { SiteTabs } from '../shared/SiteTabs'
import { usePageSetup } from '../shared/usePageSetup'
import { titleFont } from './model'
import { isOpen } from './projects'
import { shownProjects, type Shown } from './shown'
import type { Stories } from './stories'
import { StoryPicture } from './StoryPicture'
import { storyText } from './storyText'
import { storiesNote, useStories } from './useStories'
import './projects.css'
import './story.css'

/** One episode of a project's story. Only for me: anyone else gets the same few words at every address. */
export default function StoryPage() {
  const { id, n = '1' } = useParams()
  const { mine, view } = useStories()
  const project = useMemo(() => {
    if (view.state !== 'here') return undefined
    const { open, mine: own } = shownProjects(view.stories)
    return [...open, ...own].find((p) => p.id === id)
  }, [view, id])
  const at = /^\d+$/.test(n) ? Number(n) : 0
  const found = mine && project && at >= 1 && at <= project.episodes.length
  // the browser keeps a page's title in its history, also after I sign out: a project only I see isn't named there
  usePageSetup(found && isOpen(project.id) ? project.name : 'Projects', '#e3e7eb')
  return (
    <div className="projects-page">
      <div className="wrap">
        <SiteTabs current="projects" inside />
        {found ? (
          <Reader project={project} at={at} stories={mine} />
        ) : (
          <main className="no-story">
            <p role="status">
              {view.state === 'visitor'
                ? "The stories behind my projects only show when I'm signed in."
                : view.state === 'here'
                  ? "There's no story at this address."
                  : storiesNote(view)}
            </p>
            <Link to="/projects">See what I'm making</Link>
          </main>
        )}
      </div>
    </div>
  )
}

function Reader({ project: p, at, stories }: { project: Shown; at: number; stories: Stories }) {
  const go = useNavigate()
  const episode = p.episodes[at - 1]
  const cols = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const before = useRef({ id: p.id, at })

  useLayoutEffect(() => {
    const here = list.current?.children[at - 1] as HTMLElement | undefined
    if (list.current && here)
      list.current.scrollTop = here.offsetTop - list.current.offsetTop - list.current.clientHeight / 2
    // turning a page: the text starts at the top of the screen, and a screen reader is told where it is
    const turned = before.current.id === p.id && before.current.at !== at
    before.current = { id: p.id, at }
    if (!turned) return
    title.current?.focus({ preventScroll: true })
    cols.current?.scrollIntoView?.()
  }, [p.id, at])

  // built once per episode: the pictures stay when something else on the page changes
  const text = useMemo(
    () => storyText(episode.html, (picture) => <StoryPicture stories={stories} picture={picture} />),
    [episode.html, stories],
  )
  const to = (n: number) => `/projects/${p.id}/${n}`
  const near = (n: number) => p.episodes.at(n - 1)?.title
  return (
    <main style={{ '--c': p.color } as CSSProperties}>
      <Link className="back" to="/projects">
        Back to my projects
      </Link>
      <h1 className="story-name" style={{ font: titleFont(p) }}>
        {p.name}
      </h1>
      <p className="lede">{p.what}</p>
      <div className="cols" ref={cols}>
        <nav aria-label="Episodes" className="episodes">
          <ol ref={list}>
            {p.episodes.map((e, i) => (
              <li key={i}>
                <Link to={to(i + 1)} aria-current={i + 1 === at ? 'page' : undefined}>
                  <span>{i + 1}</span>
                  <span>{e.title}</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <div>
          <select
            className="pick"
            aria-label="Choose an episode"
            value={at}
            onChange={(e) => void go(to(Number(e.target.value)))}
          >
            {p.episodes.map((e, i) => (
              <option key={i} value={i + 1}>
                {i + 1}. {e.title}
              </option>
            ))}
          </select>
          <article className="read">
            <h2 ref={title} tabIndex={-1}>
              {episode.title}
            </h2>
            <p className="when">
              Episode {at} of {p.episodes.length}
              {episode.when && `, ${episode.when}`}
            </p>
            <div className="body" key={at}>
              {text}
            </div>
            <nav className="turn" aria-label="Before and next">
              {at > 1 && <Link to={to(at - 1)}>Before: {near(at - 1)}</Link>}
              {at < p.episodes.length && (
                <Link className="next" to={to(at + 1)}>
                  Next: {near(at + 1)}
                </Link>
              )}
            </nav>
          </article>
        </div>
      </div>
    </main>
  )
}
