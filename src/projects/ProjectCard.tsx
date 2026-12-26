import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { plural } from '../shared/format'
import { To } from '../shared/To'
import { titleFont } from './model'
import type { Shown } from './shown'
import type { Stories } from './stories'
import { usePicture } from './usePicture'

interface Props {
  project: Shown
  /** My stories, for the pictures of my own cards */
  stories: Stories | null
  onOver: (over: boolean) => void
}

/** A project in its own colours and letters, with a real picture of it. */
export function ProjectCard({ project: p, stories, onOver }: Props) {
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
        <h3 style={{ font: titleFont(p) }}>{p.name}</h3>
        <p>{p.what}</p>
        {last && (
          <p className="last">
            <b>Last episode</b>
            <Link to={`/projects/${p.id}/${p.episodes.length}`}>{last.title}</Link>
          </p>
        )}
        <div className="acts">
          {last && <Link to={`/projects/${p.id}/1`}>Read the story, {plural(p.episodes.length, 'episode')}</Link>}
          {p.link && (
            <To className={last && 'second'} to={p.link.to}>
              {p.link.text}
            </To>
          )}
        </div>
      </div>
    </article>
  )
}
