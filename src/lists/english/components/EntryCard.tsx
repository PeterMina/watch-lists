import { memo, useState } from 'react'
import { plural } from '../../../shared/format'
import { entryProgress, formOf, key, type Entry, type FormResult } from '../model'
import { countText, metaLine, otherSeasonsText, rowName, tickLabel } from '../text'
import { EntryForm } from './EntryForm'

interface Props {
  entry: Entry
  onTick: (id: string, k: string, on: boolean) => void
  onChange: (id: string, result: Extract<FormResult, { ok: true }>) => void
  onRemove: (entry: Entry) => void
}

/** One movie, series or set of lessons, on its own colored page, with a tick box for every episode. */
export const EntryCard = memo(function EntryCard({ entry, onTick, onChange, onRemove }: Props) {
  const [allSeasons, setAllSeasons] = useState(false)
  const [editing, setEditing] = useState(false)
  const p = entryProgress(entry)
  const watched = new Set(entry.watched)
  const count = entry.seasons.length

  const box = (season: number, episode: number, big = false) => {
    const k = key(season, episode)
    const done = watched.has(k)
    const cls = ['ep', done && 'done', p.next === k && 'up', big && 'big'].filter(Boolean).join(' ')
    return (
      <button
        type="button"
        className={cls}
        data-key={k}
        aria-pressed={done}
        aria-label={tickLabel(entry, k)}
        onClick={() => onTick(entry.id, k, !done)}
      >
        {big ? '' : episode}
      </button>
    )
  }

  const seasonsShown = allSeasons ? entry.seasons.map((_, i) => i + 1) : [p.season]

  return (
    <article className={`card c${entry.color}`} id={`entry-${entry.id}`} aria-label={entry.name}>
      <header>
        <h3>{entry.name}</h3>
        {countText(entry) && <span className="count">{countText(entry)}</span>}
      </header>
      <p className="meta">{metaLine(entry)}</p>

      {editing ? (
        <EntryForm
          mode="change"
          initial={formOf(entry)}
          onCancel={() => setEditing(false)}
          onDone={(_, r) => {
            onChange(entry.id, r)
            setEditing(false)
          }}
        />
      ) : (
        <>
          {entry.kind === 'movie' ? (
            <div className="movie-tick">
              {box(1, 1, true)}
              <span aria-hidden="true">Watched</span>
            </div>
          ) : (
            <>
              {seasonsShown.map((s) => (
                <div className="season" key={s}>
                  <span className="name">{rowName(entry, s)}</span>
                  <ol className="eps">
                    {Array.from({ length: entry.seasons[s - 1] }, (_, e) => (
                      <li key={e}>{box(s, e + 1)}</li>
                    ))}
                  </ol>
                </div>
              ))}
              {count > 1 && (
                <p className="more">
                  <button type="button" className="link" onClick={() => setAllSeasons((v) => !v)}>
                    {allSeasons ? `Show only season ${p.season}` : otherSeasonsText(count, p.season)}
                  </button>
                </p>
              )}
            </>
          )}
          {!p.next && !p.finished && (
            <p className="note">
              You ticked the last one. {plural(p.total - p.done, entry.kind === 'lessons' ? 'lesson' : 'episode')}{' '}
              before it {p.total - p.done === 1 ? 'is' : 'are'} still unticked.
            </p>
          )}
          <div className="tools">
            <button type="button" className="link" onClick={() => setEditing(true)}>
              Change
            </button>
            <button type="button" className="link" onClick={() => onRemove(entry)}>
              Remove
            </button>
          </div>
        </>
      )}
    </article>
  )
})
