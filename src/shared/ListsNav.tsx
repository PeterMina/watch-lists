import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { ListId } from '../lists/registry'
import { useLists } from '../lists/useLists'
import { SyncLine } from '../sync/SyncLine'
import './lists-nav.css'

/** The bar at the top of each list: home on the left, the other lists on the right. When signed in, a line under it. */
export function ListsNav({ current }: { current: ListId }) {
  const row = useRef<HTMLElement>(null)
  const lists = useLists()
  // on a phone the names are one line that you swipe: it opens where you are
  useLayoutEffect(() => {
    const here = row.current?.querySelector<HTMLElement>('[aria-current]')
    if (here) row.current!.scrollLeft = here.offsetLeft - row.current!.offsetLeft - 24
  }, [current])
  return (
    <>
      <nav className="lists-nav" aria-label="My lists">
        <Link to="/">All my lists</Link>
        <span ref={row}>
          {lists
            .filter((l) => l.path)
            .map((l) =>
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
