import { Link } from 'react-router'
import './site-tabs.css'

/** The two halves of the site, at the top of both. `inside`: a page that belongs to that half. */
export function SiteTabs({ current, inside = false }: { current: 'lists' | 'projects'; inside?: boolean }) {
  const here = (tab: string) => (tab === current ? (inside ? 'true' : 'page') : undefined)
  return (
    <nav className="site-tabs" aria-label="My site">
      <Link to="/" aria-current={here('lists')}>
        <span>My lists</span>
      </Link>
      <Link to="/projects" aria-current={here('projects')}>
        <span>Projects</span>
      </Link>
    </nav>
  )
}
