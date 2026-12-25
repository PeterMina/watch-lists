import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { plural } from '../shared/format'
import { titleFont } from './model'
import type { Shown } from './shown'
import type { Stories } from './stories'
import { usePicture } from './usePicture'

interface Props {
  project: Shown
  /** The title's level: my own cards stand under a heading of their own */
  level: 'h2' | 'h3'
  /** My stories, for the pictures of my own cards */
  stories: Stories | null
  onOver: (over: boolean) => void
}

/** A project in its own colours and letters, with a real picture of it. */
export function ProjectCard({ project: p, level: Title, stories, onOver }: Props) {
  const mine = usePicture(stories, p.myPicture)
  const picture = p.picture ?? mine
  const last = p.episodes.at(-1)
  const style = {
    '--c': p.color,
    '--bg': p.bg,
    '--fg': p.fg,
    '--button': p.button,
    '--button-text': p.buttonText,
  } as CSSProperties
  return (
    <article
      className={['project', p.shape].filter(Boolean).join(' ')}
      style={style}
      onMouseOver={() => onOver(true)}
      onMouseOut={() => onOver(false)}
    >
      <div
        className="pic"
        style={{
          backgroundColor: p.pictureBg,
          backgroundImage: picture ? `url("${picture}")` : undefined,
          backgroundPosition: p.at,
          backgroundSize: p.fit,
        }}
      />
      <div className="text">
        <Title style={{ font: titleFont(p) }}>{p.name}</Title>
        <p>{p.what}</p>
        {last && (
          <p className="last">
            <b>Last episode</b>
            <Link to={`/projects/${p.id}/${p.episodes.length}`}>{last.title}</Link>
          </p>
        )}
        <div className="acts">
          {last && <Link to={`/projects/${p.id}/1`}>Read the story, {plural(p.episodes.length, 'episode')}</Link>}
          {p.link && <Go {...p.link} second={!!last} />}
        </div>
      </div>
    </article>
  )
}

/** To a page of this site, or to another site in a new tab. */
function Go({ text, to, second }: { text: string; to: string; second: boolean }) {
  const className = second ? 'second' : undefined
  return to.startsWith('/') ? (
    <Link className={className} to={to}>
      {text}
    </Link>
  ) : (
    <a className={className} href={to} target="_blank" rel="noopener">
      {text}
    </a>
  )
}
