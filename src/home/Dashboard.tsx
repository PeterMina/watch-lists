import { Fragment } from 'react'
import type { ListId } from '../lists/registry'
import { useLists } from '../lists/useLists'
import { ProjectPosters } from '../projects/ProjectPosters'
import { lengthOf, shownProjects } from '../projects/shown'
import { storiesNote, useStories } from '../projects/useStories'
import { minutesOf } from '../shared/arabic'
import { joinAnd, plural, weekdayText } from '../shared/format'
import { Groups, type GroupInfo } from '../shared/Groups'
import { Posters } from '../shared/Posters'
import { weekOf } from '../streak/model'
import { Streak } from '../streak/Streak'
import { useMarks } from '../streak/useMarks'
import { Week } from '../streak/Week'
import { Art } from './Art'
import { GroupCards } from './GroupCards'
import { GROUPS, type Group } from './groups'
import { daysOf, openList } from './today'
import type { Places } from './usePlaces'
import './dashboard.css'

/** The groups in my order: what I do every day comes first. */
const [WATCHING, LEARNING, TRAINING, FAITH] = GROUPS
const MINE = [FAITH, TRAINING, LEARNING, WATCHING]
const NEVER: ReadonlySet<string> = new Set()

/** The home page for me: my day, and my lists and projects in groups. In each group the poster I used last is open. */
export function Dashboard({ places }: { places: Places }) {
  const { marks, trained, first, today, streak } = useMarks()
  const days = daysOf(marks, trained, today)
  const daysAt = (id: ListId) => days.get(id) ?? NEVER
  const doneToday = (id: ListId) => daysAt(id).has(today)
  const known = useLists()
  const list = (id: ListId) => known.find((l) => l.id === id)!

  /** Under the name of an open poster: what I did today, or how far I am */
  function said(id: ListId, did: string) {
    const { episode, elnaharda, where } = places
    const at = where[id]
    if ('say' in at) return at.say
    if (id === 'elnaharda' && episode) {
      const minutes = plural(minutesOf(episode.seconds + (episode.second?.seconds ?? 0)), 'minute')
      const day = !elnaharda.watched.has(episode.id) ? 'Today' : doneToday(id) ? '✓ Watched today' : '✓ Watched'
      return `${day}, ${minutes}`
    }
    if (doneToday(id)) return `✓ ${did}`
    if (!at.done) return 'Nothing ticked yet'
    // a narrow poster leaves out what it counts: "3 of 195 done"
    const [, things, rest] = at.unit.match(/^(.*)(done|watched|finished)$/) ?? ['', '', at.unit]
    return (
      <>
        {at.done} of {at.total} <span className="things">{things}</span>
        {rest}
      </>
    )
  }

  function group({ id, name, lists, did }: Group): GroupInfo {
    const posters = lists.map((l) => {
      const at = places.where[l]
      const numbers = 'say' in at ? null : at
      return {
        ...list(l),
        to: list(l).path!,
        className: `w-${l}`,
        art: numbers?.art ?? <Art id={l} />,
        peek: (
          <>
            {numbers?.next && (
              <b dir="auto" lang={numbers.arabic ? 'ar' : undefined}>
                {numbers.next}
              </b>
            )}
            <small>{said(l, did)}</small>
          </>
        ),
        line: numbers ? numbers.done / numbers.total : undefined,
        used: { id: l, days: daysAt(l), done: numbers?.done ?? 0, total: numbers?.total ?? 1 },
      }
    })
    return {
      id,
      name,
      side: <Week days={weekOf(new Set(lists.flatMap((l) => [...daysAt(l)])), first, today)} />,
      posters: <Posters label={name} posters={posters} now={openList(posters.map((p) => p.used))} />,
      cards: <GroupCards id={id} at={places} />,
    }
  }

  const done = MINE.flatMap((g) => g.lists.filter(doneToday)).map(list)
  const open = MINE.filter((g) => !g.lists.some(doneToday)).map((g) => g.name.toLowerCase())
  return (
    <>
      <header>
        <div>
          <h1>{weekdayText(today)}</h1>
          <p className="lede">
            {done.length ? (
              <>
                Done today:{' '}
                {done.map(({ id, name, lang }, i) => (
                  <Fragment key={id}>
                    {i > 0 && (i < done.length - 1 ? ', ' : ' and ')}
                    {lang ? <bdi lang={lang}>{name}</bdi> : name}
                  </Fragment>
                ))}
                . {open.length ? `Still open: ${joinAnd(open)}.` : 'Something in every group.'}
              </>
            ) : streak.today ? (
              'Done today on another list.' // an old tab: a newer version of the page has more lists
            ) : (
              `Nothing ticked yet today.${streak.now ? ` Tick one thing and it's ${streak.now + 1} days in a row.` : ''}`
            )}
          </p>
        </div>
        <Streak say={false} />
      </header>
      <main>
        <Groups
          rows={[
            [
              { span: 7, group: group(FAITH) },
              { span: 5, group: group(TRAINING) },
            ],
            [
              { span: 7, group: group(LEARNING) },
              { span: 5, group: group(WATCHING) },
            ],
            [{ span: 12, group: useMaking(today) }],
          ]}
        />
      </main>
    </>
  )
}

/** What I'm making: every project, also those that only I see. */
function useMaking(today: string): GroupInfo {
  const { mine, view } = useStories()
  const { open, mine: own } = shownProjects(view.state === 'here' ? view.stories : [])
  const projects = [...open, ...own]
  const note = view.state === 'here' ? '' : storiesNote(view)
  return {
    id: 'making',
    name: 'Making',
    to: '/projects',
    side: note ? (
      <p>{note}</p>
    ) : (
      <Week
        days={weekOf(new Set(projects.flatMap((p) => p.days)), '', today)}
        say={`${plural(projects.length, 'project')}, ${lengthOf(projects)}`}
      />
    ),
    posters: <ProjectPosters label="Making" projects={projects} stories={mine} />,
  }
}
