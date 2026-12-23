import { doneIn, videoLink, type Group, type ShelfId } from '../model'
import { lessonMeta, lessonName, panelText, tickLabel } from '../text'
import { Cover } from './Cover'

interface Props {
  group: Group
  shelf: ShelfId
  watched: ReadonlySet<string>
  onTick: (id: string, on: boolean) => void
  onClose: (shelf: ShelfId, id: string) => void
}

/** An open movie or series, in the colors of its own cover: every lesson with a tick box and links. */
export function LessonPanel({ group, shelf, watched, onTick, onClose }: Props) {
  return (
    <div className="panel">
      <img className="glow" src={`https://i.ytimg.com/vi/${group.lessons[0].id}/mqdefault.jpg`} alt="" />
      <div className="panel-head">
        <div>
          <h4>{group.name}</h4>
          <p>{panelText(group, doneIn(group, watched), shelf)}</p>
        </div>
        <button
          type="button"
          className="close"
          aria-label={`Close ${group.name}`}
          onClick={() => onClose(shelf, group.id)}
        >
          Close
        </button>
      </div>
      <ol className="lessons" aria-label={`${group.name} lessons`}>
        {group.lessons.map((l) => {
          const on = watched.has(l.id)
          const label = tickLabel(group, l)
          return (
            <li key={l.id} className={on ? 'on' : undefined}>
              <button
                type="button"
                id={`lesson-${l.id}`}
                className="tick"
                aria-pressed={on}
                aria-label={label}
                onClick={() => onTick(l.id, !on)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12.5 10 17.5 19.5 7" />
                </svg>
              </button>
              <span className="pic">
                <Cover id={l.id} />
              </span>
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
    </div>
  )
}
