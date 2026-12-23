import { memo } from 'react'
import type { Title } from '../model'
import { infoLine, MADE_BY, tickLabel } from '../text'

interface Props {
  t: Title
  shown: boolean
  watched: boolean
  next: boolean
  onTick: (id: string) => void
}

/** One movie, show season, special or short film, with its tick box. Titles not out yet can't be ticked. */
export const Row = memo(function Row({ t, shown, watched, next, onTick }: Props) {
  const classes = [
    'row',
    watched && 'done',
    next && 'next',
    t.switch !== 'movies' && t.switch !== 'shows' && 'extra',
    t.coming && 'coming',
  ]
  return (
    <li className={classes.filter(Boolean).join(' ')} hidden={!shown} data-id={t.id}>
      {t.coming ? (
        <span className="tick soon" aria-hidden="true" />
      ) : (
        <button
          type="button"
          className="tick"
          aria-pressed={watched}
          aria-label={tickLabel(t)}
          onClick={() => onTick(t.id)}
        >
          ✓
        </button>
      )}
      <div>
        <h3>
          {t.name}
          {next && <span className="flag">Next up</span>}
        </h3>
        <p className="info">
          {infoLine(t)}
          {/* the space lets the studio label move to its own line on a narrow screen */}
          {MADE_BY[t.group] && (
            <>
              {' '}
              <span className="by">{MADE_BY[t.group]}</span>
            </>
          )}
        </p>
        {t.note && <p className="note">{t.note}</p>}
      </div>
      {t.where && !t.coming && <p className="where-to">On {t.where}</p>}
    </li>
  )
})
