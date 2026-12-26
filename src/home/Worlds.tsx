import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { ListId } from '../lists/registry'
import { useLists } from '../lists/useLists'
import { Art } from './Art'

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
              {numbers?.art ?? <Art id={id} />}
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
