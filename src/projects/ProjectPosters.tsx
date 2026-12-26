import type { CSSProperties } from 'react'
import { Posters, type Poster } from '../shared/Posters'
import { titleFont } from './model'
import { latestFirst, lengthOf, type Shown } from './shown'
import type { Stories } from './stories'
import { usePicture } from './usePicture'
import './project-posters.css'

interface Props {
  label: string
  projects: Shown[]
  /** My stories, for the pictures of my own projects */
  stories: Stories | null
  onOver?: (id: string | null) => void
}

/** Projects as posters, the one I worked on last first. For me each one opens its last episode. */
export function ProjectPosters({ label, projects, stories, onOver }: Props) {
  const posters = latestFirst(projects).map((p): Poster => {
    const last = p.episodes.at(-1)
    return {
      id: p.id,
      to: last ? `/projects/${p.id}/${p.episodes.length}` : p.link!.to,
      className: 'project-poster',
      style: { '--bg': p.bg, '--fg': p.fg, '--title': titleFont(p, 'var(--size)/1.08') } as CSSProperties,
      art: <Picture project={p} stories={stories} />,
      name: p.name,
      peek: (
        <>
          <b dir="auto">{last?.title ?? p.what}</b>
          <small>{lengthOf([p])}</small>
        </>
      ),
    }
  })
  return <Posters label={label} posters={posters} now={posters[0].id} onOver={onOver} />
}

function Picture({ project: p, stories }: Pick<Props, 'stories'> & { project: Shown }) {
  const mine = usePicture(stories, p.myPicture)
  const picture = p.picture ?? mine
  return (
    <i
      style={{
        backgroundColor: p.pictureBg,
        backgroundImage: picture ? `url("${picture}")` : undefined,
        backgroundPosition: p.at,
      }}
    />
  )
}
