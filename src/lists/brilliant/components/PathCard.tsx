import type { ChangeEvent, MouseEvent } from 'react'
import { countText, courseUrl, doneIn, type Path } from '../model'
import { Shape } from './Shape'

interface Props {
  path: Path
  watched: ReadonlySet<string>
  /** The course that's next, if it's in this path */
  next?: string
  /** The course you just finished */
  fresh: string
  open: boolean
  onToggle: (e: MouseEvent<HTMLButtonElement>, path: Path) => void
  onTick: (e: ChangeEvent<HTMLInputElement>, path: Path, slug: string) => void
}

/** One learning path. Click it to see its courses. */
export function PathCard({ path, watched, next, fresh, open, onToggle, onTick }: Props) {
  const { courses, subject } = path
  const done = doneIn(path, watched)
  return (
    <article className={`path ${subject.toLowerCase()}${open ? ' open' : ''}`}>
      <header>
        <Shape
          faces={courses.map((c) => watched.has(c.slug))}
          subject={subject}
          pop={courses.findIndex((c) => c.slug === fresh)}
        />
        <div>
          <h3>
            <button type="button" id={`path-${path.id}`} aria-expanded={open} onClick={(e) => onToggle(e, path)}>
              {path.name}
            </button>
            {done === courses.length && <span className="badge">Done</span>}
          </h3>
          <p>{countText(path, done)}</p>
        </div>
        <i className="chev" />
      </header>
      {open && (
        <ul>
          {courses.map((c, i) => (
            <li key={c.slug} className={c.slug === next ? 'is-next' : undefined}>
              <Shape faces={courses.map((_, j) => j === i && watched.has(c.slug))} subject={subject} hint={i} />
              <div>
                <a href={courseUrl(c.slug)} target="_blank" rel="noreferrer">
                  {c.name}
                </a>
                {c.slug === next && <small>Next up</small>}
              </div>
              <input
                type="checkbox"
                id={`tick-${path.id}-${c.slug}`}
                aria-label={c.name}
                checked={watched.has(c.slug)}
                onChange={(e) => onTick(e, path, c.slug)}
              />
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
