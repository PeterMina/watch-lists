import { useMemo, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { plural } from '../shared/format'
import { dayName, skyline } from './model'
import type { Shown } from './shown'

/** What the mouse is on: a project's card, or one of its blocks. */
export interface Over {
  id: string
  block?: { day: string; n: number }
}

interface Props {
  projects: Shown[]
  over: Over | null
  onOver: (over: Over | null) => void
}

/** A block for each step, on the day it happened, in its project's colour. For me each one opens its episode. */
export function Skyline({ projects, over, onOver }: Props) {
  const days = useMemo(() => skyline(projects), [projects])
  const byId = new Map(projects.map((p) => [p.id, p]))
  const every = Math.ceil(days.length / 31) // more days than fit: a number under every second or third one
  return (
    <section className="sky" aria-label="My projects, day by day" data-lit={over ? '' : undefined}>
      <div className="days">
        {days.map(({ day, blocks }, i) => (
          <div key={day} className={blocks.length ? 'day' : 'day empty'}>
            <span className="date">{i % every ? '' : Number(day.slice(8))}</span>
            <div className="stack">
              {blocks.map(({ id, n }) => {
                const p = byId.get(id)!
                const episode = p.episodes.at(n - 1)
                const props = {
                  className: over?.id === id ? 'block lit' : 'block',
                  style: { '--c': p.color } as CSSProperties,
                  onMouseOver: () => onOver({ id, block: { day, n } }),
                  onMouseOut: () => onOver(null),
                }
                return episode ? (
                  <Link
                    key={`${id}-${n}`}
                    {...props}
                    to={`/projects/${id}/${n}`}
                    // the keyboard goes to the stories from their cards, not through every block
                    tabIndex={-1}
                    aria-label={`${dayName(day)}, ${p.name}, episode ${n}: ${episode.title}`}
                  />
                ) : (
                  <i key={`${id}-${n}`} {...props} />
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <Caption projects={projects} over={over} first={days[0].day} last={days.at(-1)!.day} count={days.length} />
    </section>
  )
}

type CaptionProps = Pick<Props, 'projects' | 'over'> & { first: string; last: string; count: number }

function Caption({ projects, over, first, last, count }: CaptionProps) {
  const p = over?.block && projects.find((one) => one.id === over.id)
  if (p && over.block) {
    const { day, n } = over.block
    const episode = p.episodes.at(n - 1)
    return (
      <p className="tells">
        <b>
          {dayName(day)}, {p.name}.
        </b>
        {episode && ` Episode ${n}: ${episode.title}`}
      </p>
    )
  }
  const total = projects.reduce((sum, one) => sum + one.days.length, 0)
  const read = projects.some((one) => one.episodes.length)
  return (
    <p className="tells">
      <b>
        {read ? plural(total, 'episode') : plural(total, 'step')} in {plural(count, 'day')}
        {read ? '.' : ','}
      </b>{' '}
      {read
        ? 'Every block is one episode, on the day it happened. Press one to read it.'
        : `from ${dayName(first)} to ${dayName(last)}. Every block is one step, in its project's colour.`}
    </p>
  )
}
