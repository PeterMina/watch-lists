import type { Arc, OnePaceList } from '../model'
import { hereText, type Progress } from '../progress'
import { stopLabel, stopText, stopTitle } from '../text'

interface Props {
  list: OnePaceList
  watched: ReadonlySet<string>
  progress: Progress
  onOpenArc: (a: Arc) => void
}

/** A round stop for every arc, in order. Tap one to jump to its card. */
export function VoyageStrip({ list, watched, progress: p, onOpenArc }: Props) {
  const here = p.next?.arc ?? null
  return (
    <nav className="voyage" aria-label="Arcs">
      <ol>
        {list.arcs.map((a) => {
          const w = a.items.filter((it) => watched.has(it.id)).length
          const t = a.items.length
          const cls = ['stop']
          if (a.extra) cls.push('extra')
          if (a.movies) cls.push('movie')
          if (a.filler) cls.push('filler')
          if (w === t) cls.push('done')
          if (w > 0 && w < t) cls.push('part')
          if (a === here) cls.push('here')
          return (
            <li key={a.slug} className={a.filler ? 'filler-stop' : a.movies ? 'film-stop' : undefined}>
              <button
                type="button"
                className={cls.join(' ')}
                title={stopTitle(a)}
                aria-label={stopLabel(a, w, t)}
                onClick={() => onOpenArc(a)}
              >
                {stopText(a)}
              </button>
            </li>
          )
        })}
      </ol>
      <p>
        {here ? (
          <>
            <b>
              {p.arcsDone} of {p.arcsMain}
            </b>{' '}
            arcs done. {hereText(here)}
          </>
        ) : (
          <>
            <b>All {p.arcsMain}</b> arcs done.
          </>
        )}
      </p>
    </nav>
  )
}
