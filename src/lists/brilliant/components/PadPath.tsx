import type { ChangeEvent } from 'react'
import { countText, courseUrl, doneIn, type Path } from '../model'
import { Guide } from './Guide'
import { Pad } from './Pad'
import { PathIcon } from './PathIcon'

interface Props {
  path: Path
  watched: ReadonlySet<string>
  /** The course that's next, if it's in this path: the guide stands there */
  next?: string
  onTick: (e: ChangeEvent<HTMLInputElement>, path: Path, slug: string) => void
}

/** One learning path as Brilliant shows a course: its card on the left, a winding way of pads on the right. */
export function PadPath({ path, watched, next, onTick }: Props) {
  const done = doneIn(path, watched)
  const all = done === path.courses.length
  return (
    <div className="course">
      <div className="course-card">
        <PathIcon id={path.id} />
        <h3>{path.name}</h3>
        <p>{countText(path, done)}</p>
      </div>
      <div>
        <p className="unit">
          <b>{path.subject === 'Programming' ? 'CS' : path.subject}</b>
          {path.name}
        </p>
        <ol className="way">
          {path.courses.map((c) => (
            <li key={c.slug} className={c.slug === next ? 'is-next' : undefined}>
              <label>
                <input
                  type="checkbox"
                  id={`pad-${path.id}-${c.slug}`}
                  aria-label={c.name}
                  checked={watched.has(c.slug)}
                  onChange={(e) => onTick(e, path, c.slug)}
                />
                {c.slug === next && <Guide />}
                <Pad done={watched.has(c.slug)} />
              </label>
              <span>
                <a href={courseUrl(c.slug)} target="_blank" rel="noreferrer">
                  {c.name}
                </a>
                {c.slug === next && <small>Next up</small>}
              </span>
            </li>
          ))}
          <li className="end">
            <div>
              {all && <Guide happy />}
              <Pad done={all} end />
            </div>
            <span>{all ? 'You finished this path' : 'The end of the path'}</span>
          </li>
        </ol>
      </div>
    </div>
  )
}
