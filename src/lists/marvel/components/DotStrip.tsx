import type { MarvelProgress, MarvelState } from '../progress'
import { countable } from '../progress'

/** One dot for each title that shows: pink when watched, yellow for Next up. Grouped by section. */
export function DotStrip({ p, state }: { p: MarvelProgress; state: MarvelState }) {
  return (
    <div className="dots" role="img" aria-label={`One dot for each title: ${p.done} of ${p.total} watched`}>
      {p.sections.map((sec) => {
        const items = sec.items.filter((t) => countable(state, t))
        if (!items.length) return null
        return (
          <div className="grp" key={sec.id}>
            <div className="row-of-dots">
              {items.map((t) => (
                <i key={t.id} className={state.watched.has(t.id) ? 'on' : p.next?.id === t.id ? 'next' : undefined} />
              ))}
            </div>
            <span className="lbl">
              {sec.stop === 'Before' ? 'Before' : sec.id.startsWith('phase') ? `Phase ${sec.stop}` : `Part ${sec.stop}`}
            </span>
          </div>
        )
      })}
    </div>
  )
}
