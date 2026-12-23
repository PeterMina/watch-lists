import { formatMinutes } from '../../../shared/format'
import { isScreen, type Arc, type Item } from '../model'
import { HIDDEN_TITLE, isFillerNameShown, isTitleShown, type Progress, type Switches } from '../progress'
import {
  arcHeading,
  arcMetaLines,
  arcNotes,
  arcNumText,
  episodeBoxText,
  rowMeta,
  rowNumber,
  rowTags,
  tickLabel,
} from '../text'
import { CheckIcon, FilmIcon, TvIcon } from './icons'

interface Props {
  arc: Arc
  watched: ReadonlySet<string>
  progress: Progress
  switches: Switches
  open: boolean
  onOpenChange: (slug: string, open: boolean) => void
  onTick: (id: string) => void
}

/** One arc (or extra, or optional card) with its parts and episodes to tick. */
export function ArcCard({ arc: a, watched, progress: p, switches, open, onOpenChange, onTick }: Props) {
  const w = a.items.filter((it) => watched.has(it.id)).length
  const t = a.items.length
  const here = p.next?.arc === a
  const rows = a.items.filter((it) => it.kind !== 'ep')
  const eps = a.items.filter((it) => it.kind === 'ep')
  const nameShown = a.filler ? isFillerNameShown(a, p, switches, w) : true
  const box = eps.length ? episodeBoxText(a) : null

  const cls = ['arc']
  if (a.extra) cls.push('extra-arc')
  if (a.movies) cls.push('movie-arc')
  if (a.filler) cls.push('filler-arc')
  if (w === t) cls.push('done-arc')

  return (
    <details
      className={cls.join(' ')}
      id={`arc-${a.slug}`}
      open={open}
      onToggle={(e) => onOpenChange(a.slug, e.currentTarget.open)}
    >
      <summary>
        <span className="num">{a.movies ? a.hasMovie ? <FilmIcon /> : <TvIcon /> : arcNumText(a)}</span>
        <div>
          <h2>
            <span className={nameShown ? 'hname' : 'hname hidden-name'}>{nameShown ? a.title : arcHeading(a)}</span>
            {here && <span className="here-flag">You are here</span>}
          </h2>
          {arcMetaLines(a).map((line) => (
            <p className="arc-meta" key={line}>
              {line}
            </p>
          ))}
        </div>
        <div className="arc-count">
          <b>
            {w} of {t}
          </b>
          <span>{w === t ? 'done' : 'watched'}</span>
          <span className="mini">
            <i style={{ width: `${(100 * w) / t}%` }} />
          </span>
        </div>
      </summary>

      <div className="arc-body">
        {arcNotes(a).map((n) => (
          <p className="arc-note" key={n}>
            {n}
          </p>
        ))}
        {rows.length > 0 && (
          <ol className="parts">
            {rows.map((it) => (
              <PartRow
                key={it.id}
                item={it}
                watched={watched.has(it.id)}
                next={it === p.next}
                titleShown={isTitleShown(it, p, switches, watched)}
                onTick={onTick}
              />
            ))}
          </ol>
        )}
        {box && (
          <div className={a.filler ? 'gap filler-box' : 'gap'}>
            <h3>{box.heading}</h3>
            {box.text && <p>{box.text}</p>}
            <div className="eps">
              {eps.map((it) => {
                const on = watched.has(it.id)
                return (
                  <button
                    key={it.id}
                    id={it.id}
                    type="button"
                    className={'ep' + (on ? ' watched' : '') + (it === p.next ? ' next' : '')}
                    aria-pressed={on}
                    aria-label={tickLabel(it)}
                    onClick={() => onTick(it.id)}
                  >
                    {it.n}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </details>
  )
}

interface RowProps {
  item: Item
  watched: boolean
  next: boolean
  titleShown: boolean
  onTick: (id: string) => void
}

function PartRow({ item: it, watched, next, titleShown, onTick }: RowProps) {
  const cls = ['part']
  if (isScreen(it)) cls.push('movie')
  if (watched) cls.push('watched')
  if (next) cls.push('next')
  return (
    <li className={cls.join(' ')} id={it.id}>
      <button
        type="button"
        className="tick"
        aria-pressed={watched}
        aria-label={tickLabel(it)}
        onClick={() => onTick(it.id)}
      >
        <CheckIcon />
      </button>
      <span className="pn">{rowNumber(it)}</span>
      <div>
        <span className={titleShown ? 'pt' : 'pt hidden'}>{titleShown ? it.title : HIDDEN_TITLE}</span>
        {rowTags(it).map((tag) => (
          <span className="tagline" key={tag}>
            {tag}
          </span>
        ))}
        {rowMeta(it).map((m) => (
          <span className="pm" key={m}>
            {m}
          </span>
        ))}
      </div>
      <span className="pd">{formatMinutes(it.min)}</span>
    </li>
  )
}
