import { useEffect } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router'
import HomePage from './home/HomePage'
import ConanPace from './lists/conan/ConanPace'
import EnglishLog from './lists/english/EnglishLog'
import MarvelPace from './lists/marvel/MarvelPace'
import OnePaceLog from './lists/one-pace/OnePaceLog'
import { SyncProvider } from './sync/SyncProvider'

/** A new page starts at the top, unless the link points somewhere in it (#part-id). */
function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

function NotFound() {
  return (
    <main style={{ padding: 24, fontFamily: 'Figtree, system-ui, sans-serif' }}>
      <h1>That page isn't here</h1>
      <p>
        <Link to="/">Go to all my lists</Link>
      </p>
    </main>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTop />
      <SyncProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/conan-pace" element={<ConanPace />} />
          <Route path="/one-pace-log" element={<OnePaceLog />} />
          <Route path="/marvel-pace" element={<MarvelPace />} />
          <Route path="/english-log" element={<EnglishLog />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </SyncProvider>
    </BrowserRouter>
  )
}
