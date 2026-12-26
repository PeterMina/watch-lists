import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Torch } from '../lists/bootdev/components/Gate'
import { Mentor } from '../lists/bootdev/components/Mentor'
import { Block, UP } from '../lists/brilliant/components/City'
import { Guide } from '../lists/brilliant/components/Guide'
import { Beams } from '../lists/courses/components/Beams'
import { Crowd } from '../lists/courses/components/Crowd'
import { StageScene } from '../lists/courses/components/StageScene'
import { Cat } from '../lists/deepstash/components/Pile'
import { Cross } from '../lists/elnaharda/components/Cross'
import { Lamp } from '../lists/elnaharda/components/Lamps'
import { Hang } from '../lists/kholysthenics/components/Plates'
import { Gem } from '../lists/marvel/components/Gems'
import type { ListId } from '../lists/registry'
import { useLists } from '../lists/useLists'

interface Numbers {
  done: number
  total: number
  /** What the numbers count */
  unit: string
  next?: string | null
  /** `next` is in Arabic */
  arabic?: boolean
  /** What stands in this world, when that depends on where I am */
  art?: ReactNode
}
/** Where I am in a list. When that's only for me, or there's nothing yet: what the list is. */
export type Where = Numbers | { say: string }

const Peek = ({ done, total, unit, next, arabic }: Numbers) => (
  <>
    {next && (
      <b dir="auto" lang={arabic ? 'ar' : undefined}>
        {next}
      </b>
    )}
    <small>
      {done} of {total} {unit}
    </small>
  </>
)

const Tower = ({ subject, n, done, cube }: { subject: string; n: number; done: number; cube?: boolean }) => (
  <span className={`tower ${subject}`}>
    {cube && <Guide />}
    <svg viewBox={`0 ${-n * UP} 80 ${n * UP + 40}`}>
      {Array.from({ length: n }, (_, k) => (
        <Block key={k} y={-(k + 1) * UP + 1} solid={k < done} />
      ))}
    </svg>
  </span>
)

/** What stands in each world: pieces of the page it opens. */
const ART: Record<ListId, ReactNode> = {
  'conan-pace': <i className="photo" />,
  'one-pace-log': <i className="photo" />,
  'marvel-pace': (
    <>
      <i className="photo" />
      <i className="rays" />
      <Gem i={2} full={1} />
    </>
  ),
  'english-log': (
    <>
      <i className="film" />
      <i className="seats" />
      <i className="seats near" />
    </>
  ),
  'bootdev-log': (
    <>
      <Torch side="left" />
      <Mentor />
    </>
  ),
  'brilliant-log': (
    <>
      <Tower subject="math" n={6} done={4} />
      <Tower subject="programming" n={5} done={3} cube />
      <Tower subject="science" n={4} done={2} />
    </>
  ),
  'deepstash-log': (
    <div className="books">
      <Cat />
      {['#ffb52e', '#1d2f6f', '#fff6e4', '#d6402b', '#0f7a6c'].map((c, i) => (
        <i key={c} style={{ background: c, width: [230, 262, 214, 248, 270][i], height: [40, 34, 28, 44, 36][i] }} />
      ))}
    </div>
  ),
  'my-courses': (
    <>
      <Beams rig={['on', 'on', 'off', 'off', 'on', 'off', 'on', 'on']} />
      <StageScene />
      <Crowd done={Array.from({ length: 60 }, (_, i) => i % 3 === 0)} />
    </>
  ),
  kholysthenics: <Hang kg={20} drop={190} />,
  elnaharda: (
    <>
      <i className="cloth" />
      <Lamp light="on" />
      <Cross />
    </>
  ),
  'holy-bible': (
    <>
      <i className="stars" />
      <span className="spines">
        {['law', 'history', 'wisdom', 'prophets', 'gospels', 'paul', 'letters', 'end'].map((cloth, i) => (
          <i key={cloth} className={`cloth-${cloth}`} style={{ height: [232, 262, 246, 218, 270, 240, 226, 254][i] }} />
        ))}
      </span>
      <i className="plank" />
    </>
  ),
}

/** Every list as a tall slice of its own world. The one you point at opens up. */
export function Worlds({ at }: { at: Record<ListId, Where> }) {
  const lists = useLists()
  return (
    <nav className="worlds" aria-label="Go to a list">
      {lists.map(({ id, name, lang, path }) => {
        const where = at[id]
        const numbers = 'say' in where ? null : where
        return (
          <Link key={id} to={path!} className={`world w-${id}`}>
            <span className="art" aria-hidden="true">
              {numbers?.art ?? ART[id]}
            </span>
            <span className="name" lang={lang}>
              {name}
            </span>
            <span className="peek">{'say' in where ? <small>{where.say}</small> : <Peek {...where} />}</span>
            {numbers && <i className="line" style={{ width: `${(100 * numbers.done) / numbers.total}%` }} />}
          </Link>
        )
      })}
    </nav>
  )
}
