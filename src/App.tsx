import { useEffect, type ReactNode } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router'
import HomePage from './home/HomePage'
import Bible from './lists/bible/Bible'
import BootdevLog from './lists/bootdev/BootdevLog'
import BrilliantLog from './lists/brilliant/BrilliantLog'
import ConanPace from './lists/conan/ConanPace'
import MyCourses from './lists/courses/MyCourses'
import DeepstashLog from './lists/deepstash/DeepstashLog'
import Elnaharda from './lists/elnaharda/Elnaharda'
import EnglishLog from './lists/english/EnglishLog'
import Kholysthenics from './lists/kholysthenics/Kholysthenics'
import LogDay from './lists/kholysthenics/LogDay'
import MarvelPace from './lists/marvel/MarvelPace'
import OnePaceLog from './lists/one-pace/OnePaceLog'
import ProjectsPage from './projects/ProjectsPage'
import StoryPage from './projects/StoryPage'
import { usePageSetup } from './shared/usePageSetup'
import { recordDays } from './streak/record'
import { useSync } from './sync/context'
import { SyncProvider } from './sync/SyncProvider'

/** A new page starts at the top, unless the link points somewhere in it (#part-id). */
function ScrollToTop() {
  const { pathname, hash } = useLocation()
  // the episodes of one story are one page: it moves to the text by itself
  const page = pathname.replace(/^(\/projects\/[^/]+)\/.*$/, '$1')
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [page, hash])
  return null
}

function NotFound() {
  usePageSetup("That page isn't here", '#fff')
  return (
    <main style={{ padding: 24, fontFamily: 'Figtree, system-ui, sans-serif' }}>
      <h1>That page isn't here</h1>
      <p>
        <Link to="/">Go to all my lists</Link>
      </p>
    </main>
  )
}

/** A page only for me. Anyone else gets what they get at a wrong address. */
const OnlyMe = ({ children }: { children: ReactNode }) => (useSync().isMe ? children : <NotFound />)

/** Every address of the site */
export function Pages() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/conan-pace" element={<ConanPace />} />
      <Route path="/one-pace-log" element={<OnePaceLog />} />
      <Route path="/marvel-pace" element={<MarvelPace />} />
      <Route path="/english-log" element={<EnglishLog />} />
      <Route path="/bootdev-log" element={<BootdevLog />} />
      <Route path="/brilliant-log" element={<BrilliantLog />} />
      <Route path="/deepstash-log" element={<DeepstashLog />} />
      <Route path="/my-courses" element={<MyCourses />} />
      <Route path="/kholysthenics" element={<Kholysthenics />} />
      <Route path="/kholysthenics/log" element={<LogDay />} />
      <Route path="/elnaharda" element={<Elnaharda />} />
      <Route
        path="/holy-bible"
        element={
          <OnlyMe>
            <Bible />
          </OnlyMe>
        }
      />
      <Route path="/projects" element={<ProjectsPage />} />
      <Route path="/projects/:id/:n?" element={<StoryPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default function App() {
  useEffect(recordDays, [])
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTop />
      <SyncProvider>
        <Pages />
      </SyncProvider>
    </BrowserRouter>
  )
}
