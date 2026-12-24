import { useLayoutEffect, useRef, useState } from 'react'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { TicksFooter } from '../../shared/TicksFooter'
import { useHold } from '../../shared/useHold'
import { usePageSetup } from '../../shared/usePageSetup'
import { useSync } from '../../sync/context'
import { FilmPanel } from './components/FilmPanel'
import { LessonList } from './components/LessonList'
import { StagePanel } from './components/StagePanel'
import { VideoStrip } from './components/VideoStrip'
import { addVideo, COURSES, takeVideoBack, type CourseId } from './model'
import {
  clearTicks,
  fileOf,
  parseState,
  readCoursesState,
  readFile,
  serializeState,
  STORAGE_KEY,
  tickCount,
  type CoursesState,
} from './state'
import './courses.css'
import './shine.css'

/** What a panel says when there are no lessons to show in it. */
function noteFor(isMe: boolean, status: string) {
  if (!isMe) return "My lessons and progress only show when I'm signed in."
  if (status === 'starting' || status === 'saving') return 'Getting my lessons from my account…'
  if (status === 'offline') return "I'm offline. My lessons come back when I'm online."
  return "My lessons aren't here yet. Load them from a file, at the bottom of this page."
}

const NOTHING = parseState(null)

/** The courses I bought and want to finish. The lessons are private: everyone else sees only the two names. */
export default function MyCourses() {
  usePageSetup('My Courses', '#0b0b0c')
  const { isMe, status } = useSync()
  const [state, setState] = useStoredState<CoursesState>(STORAGE_KEY, parseState, serializeState)
  const [picked, setPicked] = useState<CourseId>('stage')
  const hold = useHold()
  const heading = useRef<HTMLHeadingElement>(null)
  const below = useRef<HTMLDivElement>(null)
  const goToList = useRef(false)

  /** What the page may show: everything of mine, or nothing at all. */
  const { lessons, watched, tried, posted } = isMe ? state : NOTHING
  const { stage, film } = lessons
  const shown: CourseId = picked === 'stage' ? (stage ? 'stage' : 'film') : film ? 'film' : 'stage'
  const listed = shown === 'stage' ? stage : film
  const note = noteFor(isMe, status)

  useLayoutEffect(() => {
    if (!goToList.current) return
    goToList.current = false
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    heading.current?.focus({ preventScroll: true })
    below.current?.scrollIntoView?.({ behavior: still ? 'instant' : 'smooth', block: 'start' })
  })

  const [, redraw] = useState(0)
  const showList = (id: CourseId) => {
    goToList.current = true
    setPicked(id)
    redraw((n) => n + 1) // also when that course is already the one below
  }

  const toggle = (field: 'watched' | 'tried') => (lesson: string, button: Element) => {
    hold(button)
    setState((s) => {
      const ids = new Set(s[field])
      if (!ids.delete(lesson)) ids.add(lesson)
      return { ...s, [field]: ids }
    })
  }

  return (
    <div className="courses-page">
      <div className="wrap">
        <ListsNav current="my-courses" />
      </div>
      <main>
        <div className="wrap">
          <h1>My Courses</h1>
          <p className="lede">
            {isMe ? 'Two courses I bought, and the next lesson in each one.' : "Two courses I'm working through."}
          </p>
        </div>
        <div className="rooms">
          <StagePanel course={stage} note={note} watched={watched} tried={tried} onList={() => showList('stage')} />
          <FilmPanel course={film} note={note} watched={watched} onList={() => showList('film')} />
        </div>
        {film && (
          <VideoStrip
            posted={posted}
            onPosted={() => setState((s) => ({ ...s, posted: addVideo(s.posted) }))}
            onTakeBack={() => setState((s) => ({ ...s, posted: takeVideoBack(s.posted) }))}
          />
        )}
        {listed && (
          <div className="wrap below" ref={below}>
            {stage && film && (
              <div className="pick" role="group" aria-label="Lessons of">
                {COURSES.map((c) => (
                  <button key={c.id} type="button" aria-pressed={shown === c.id} onClick={() => setPicked(c.id)}>
                    <bdi lang={c.id === 'film' ? 'ar' : undefined}>{c.name}</bdi>
                  </button>
                ))}
              </div>
            )}
            <LessonList
              key={shown}
              id={shown}
              course={listed}
              watched={watched}
              tried={tried}
              onWatched={toggle('watched')}
              onTried={toggle('tried')}
              headingRef={heading}
            />
          </div>
        )}
      </main>
      <div className="wrap">
        <footer className="log-footer">
          {isMe && (
            <TicksFooter
              listKey={STORAGE_KEY}
              count={tickCount(state)}
              loadLabel="Load lessons or ticks from a file"
              makeFile={() => fileOf(state)}
              readFile={(name, text) => readFile(readCoursesState(), name, text)}
              onLoad={(s) => setState(s, { fromFile: true })}
              clearQuestion="Clear your ticks and your count of videos? Your lessons stay."
              onClear={() => setState(clearTicks)}
            >
              {null}
            </TicksFooter>
          )}
          <p className="made">
            Made by Peter Mina in December 2026. Vinh Giang and Ahmed Abo Zaid did not make this page.
          </p>
        </footer>
      </div>
    </div>
  )
}
