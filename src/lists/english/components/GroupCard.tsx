import { memo } from 'react'
import { videoLink, type Group } from '../model'
import { groupCount, groupMeta, lessonMeta, lessonName, tickLabel } from '../text'

interface Props {
  group: Group
  open: boolean
  done: number
  /** Only read while the card is open. */
  watched: ReadonlySet<string>
  onToggle: (id: string) => void
  onTick: (id: string, on: boolean) => void
}

/** One movie or series on its own colored page. It opens to its lessons, each with a tick box and links. */
export const GroupCard = memo(function GroupCard({ group, open, done, watched, onToggle, onTick }: Props) {
  return (
    <article className={`group-card c${group.color}`}>
      <h3>
        <button type="button" aria-expanded={open} onClick={() => onToggle(group.id)}>
          <span className="name">{group.name}</span>
          <span className="what">{groupMeta(group)}</span>
          <span className={done ? 'count some' : 'count'}>{groupCount(group, done)}</span>
        </button>
      </h3>
      {open && (
        <ol className="lessons" aria-label={`${group.name} lessons`}>
          {group.lessons.map((l) => {
            const on = watched.has(l.id)
            const label = tickLabel(group, l)
            return (
              <li key={l.id} className={on ? 'done' : undefined}>
                <button
                  type="button"
                  id={`lesson-${l.id}`}
                  className={on ? 'ep done' : 'ep'}
                  aria-pressed={on}
                  aria-label={label}
                  onClick={() => onTick(l.id, !on)}
                />
                <div>
                  <span className="scene">{lessonName(group, l)}</span>
                  <span className="meta">{lessonMeta(l)}</span>
                </div>
                <span className="go">
                  <a href={videoLink(l)} target="_blank" rel="noreferrer" aria-label={`YouTube: ${label}`}>
                    YouTube
                  </a>
                  {l.app && (
                    <a href={l.app} target="_blank" rel="noreferrer" aria-label={`RealLife app: ${label}`}>
                      RealLife app
                    </a>
                  )}
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </article>
  )
})
