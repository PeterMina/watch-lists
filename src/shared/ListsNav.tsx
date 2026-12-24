import { Link } from 'react-router'
import { LISTS, type ListId } from '../lists/registry'
import { SyncLine } from '../sync/SyncLine'
import './lists-nav.css'

/** The bar at the top of each list: home on the left, the other lists on the right. When signed in, a line under it. */
export function ListsNav({ current }: { current: ListId }) {
  return (
    <>
      <nav className="lists-nav" aria-label="My lists">
        <Link to="/">All my lists</Link>
        <span>
          {LISTS.filter((l) => l.path).map((l) =>
            l.id === current ? (
              <Link key={l.id} to={l.path!} lang={l.lang} aria-current="page">
                {l.name}
              </Link>
            ) : (
              <Link key={l.id} to={l.path!} lang={l.lang}>
                {l.name}
              </Link>
            ),
          )}
        </span>
      </nav>
      <SyncLine />
    </>
  )
}
