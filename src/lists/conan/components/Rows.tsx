import { memo } from 'react'
import { TAG_PILL, type Case, type ConanList, type Entry } from '../model'
import {
  caseInfo,
  casePills,
  caseSlots,
  entryInfo,
  entryNote,
  entryPills,
  entryTime,
  entryTitle,
  epTitle,
  filmLabel,
  filmName,
  hours,
  inDub,
  kindOf,
  markOf,
} from '../text'

export type OnTick = (key: string) => void

function Pills({ names }: { names: string[] }) {
  if (!names.length) return null
  return (
    <span className="tags">
      {names.map((n) => (
        <span key={n} className="tag">
          {n}
        </span>
      ))}
    </span>
  )
}

interface EpProps {
  id: string
  text: string | number
  title: string
  label: string
  on: boolean
  onTick: OnTick
  film?: string
}

function EpButton({ id, text, title, label, on, onTick, film }: EpProps) {
  return (
    <button
      type="button"
      className="ep"
      data-ep={film ? undefined : id}
      data-film={film ? id : undefined}
      data-label={film}
      title={title}
      aria-label={label}
      aria-pressed={on}
      onClick={() => onTick(id)}
    >
      {text}
      <span className="tick" aria-hidden="true">
        ✓
      </span>
    </button>
  )
}

interface CaseRowProps {
  list: ConanList
  c: Case
  shown: boolean
  /** which of its episodes are ticked, like "101" */
  ticks: string
  onTick: OnTick
}

/** One case: its episodes are the buttons on the right. */
export const CaseRow = memo(function CaseRow({ list, c, shown, ticks, onTick }: CaseRowProps) {
  return (
    <div className="case" data-tier="main" hidden={!shown}>
      <i className={`mark ${markOf(c)}`} title={TAG_PILL[c.tags[0]]} />
      <div>
        <div className="titleline">
          <h3>{c.title}</h3>
          <Pills names={casePills(c)} />
        </div>
        <p className="info">{caseInfo(c)}</p>
        {inDub(list, c) && <p className="dub">In the new English dub (Crunchyroll and Netflix)</p>}
        {c.note && <p className="note">{c.note}</p>}
      </div>
      <div className="time">{hours(caseSlots(c))}</div>
      <div className="eps">
        {c.eps.map((e, k) => (
          <EpButton
            key={e}
            id={String(e)}
            text={e}
            title={epTitle(c, k)}
            label={`Episode ${e}: ${epTitle(c, k)}. Mark as watched`}
            on={ticks[k] === '1'}
            onTick={onTick}
          />
        ))}
      </div>
    </div>
  )
})

interface EntryRowProps {
  list: ConanList
  entry: Entry
  shown: boolean
  ticks: string
  onTick: OnTick
}

/** A movie or extra, or a run of one series: one button each. */
export const EntryRow = memo(function EntryRow({ list, entry, shown, ticks, onTick }: EntryRowProps) {
  const first = entry.items[0]
  const note = entryNote(list, entry)
  return (
    <div className="filmrow" hidden={!shown}>
      <i className="mark movie" title={kindOf(first)} />
      <div>
        <div className="titleline">
          <h3>{entryTitle(list, entry)}</h3>
          <Pills names={entryPills(entry)} />
        </div>
        <p className="info">{entryInfo(list, entry)}</p>
        {note && <p className="note">{note}</p>}
      </div>
      <div className="time">{entryTime(entry)}</div>
      <div className="eps">
        {entry.items.map((x, k) => (
          <EpButton
            key={x.key}
            id={x.key}
            film={filmLabel(x)}
            text={entry.series ? x.n! : filmLabel(x)}
            title={x.title}
            label={`${filmName(x)}. Mark as watched`}
            on={ticks[k] === '1'}
            onTick={onTick}
          />
        ))}
      </div>
    </div>
  )
})
