import { Link } from 'react-router'
import { LISTS, type ListId } from '../lists/registry'
import './lists-nav.css'

/** The bar at the top of each list: home on the left, the other lists on the right. */
export function ListsNav({ current }: { current: ListId }) {
  return (
    <nav className="lists-nav" aria-label="My lists">
      <Link to="/">All my lists</Link>
      <span>
        {LISTS.filter((l) => l.path).map((l) =>
          l.id === current ? (
            <Link key={l.id} to={l.path!} aria-current="page">
              {l.name}
            </Link>
          ) : (
            <Link key={l.id} to={l.path!}>
              {l.name}
            </Link>
          ),
        )}
      </span>
    </nav>
  )
}
