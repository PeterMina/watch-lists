import { memo } from 'react'
import type { Group, ShelfId } from '../model'
import { cardText, nowText, ticketLines } from '../text'
import { Cover } from './Cover'

interface Props {
  group: Group
  shelf: ShelfId
  open: boolean
  done: number
  /** Only read in Watching now, for the bar and the next lesson. */
  watched?: ReadonlySet<string>
  onToggle: (shelf: ShelfId, id: string) => void
}

/** One movie or series: its cover, its name and how far you are. A finished one is a cinema ticket. */
export const MovieCard = memo(function MovieCard({ group, shelf, open, done, watched, onToggle }: Props) {
  return (
    <h3 className={shelf === 'done' ? 'ticket' : 'movie'}>
      <button
        type="button"
        id={`card-${shelf}-${group.id}`}
        aria-expanded={open}
        onClick={() => onToggle(shelf, group.id)}
      >
        <span className="pic">
          <Cover id={group.lessons[0].id} />
        </span>
        {watched && (
          <span className="bar" aria-hidden="true">
            {group.lessons.map((l) => (
              <i key={l.id} className={watched.has(l.id) ? 'on' : undefined} />
            ))}
          </span>
        )}
        {shelf === 'done' ? (
          <span className="stub">
            <span className="name">{group.name}</span>
            {ticketLines(group, done).map((line) => (
              <span key={line} className="what">
                {line}
              </span>
            ))}
          </span>
        ) : (
          <>
            <span className="name">{group.name}</span>
            <span className="what">{watched ? nowText(group, watched) : cardText(group, done)}</span>
          </>
        )}
      </button>
    </h3>
  )
})
