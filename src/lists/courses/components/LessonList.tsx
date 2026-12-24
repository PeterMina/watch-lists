import { useState, type ReactNode, type Ref } from 'react'
import {
  COURSES,
  countIn,
  extrasText,
  lamps,
  nextLesson,
  progress,
  rows,
  type CourseId,
  type CourseLessons,
  type Lesson,
} from '../model'
import { PartTile } from './PartTile'

/** English words inside the Arabic list keep their own direction. */
const ENGLISH = { lang: 'en', dir: 'ltr' } as const

interface Props {
  id: CourseId
  course: CourseLessons
  watched: ReadonlySet<string>
  tried: ReadonlySet<string>
  /** Both get the button that was clicked, so the page can keep it in its place. */
  onWatched: (lesson: string, button: Element) => void
  onTried: (lesson: string, button: Element) => void
  headingRef: Ref<HTMLHeadingElement>
}

/** Every lesson of one course, part by part. The part I'm in is open. */
export function LessonList({ id, course, watched, tried, onWatched, onTried, headingRef }: Props) {
  /** What I opened or closed. The rest follows the next lesson. */
  const [folds, setFolds] = useState<Record<string, boolean>>({})
  const next = nextLesson(course, watched)
  const { done, total } = progress(course, watched)
  const lit = lamps(course, watched)
  const arabic = id === 'film'
  const language = arabic ? { lang: 'ar', dir: 'rtl' } : {}

  /** The folds around what I click stay open, also when the next lesson moves on. */
  const stay = (keys: string[]) => setFolds((f) => ({ ...f, ...Object.fromEntries(keys.map((k) => [k, true])) }))

  const fold = (key: string, byItself: boolean, className: string, title: ReactNode, children: ReactNode) => {
    const open = folds[key] ?? byItself
    return (
      <details className={className} open={open}>
        <summary
          onClick={(e) => {
            e.preventDefault() // the page opens it, not the browser: only my own clicks are remembered
            setFolds((f) => ({ ...f, [key]: !open }))
          }}
        >
          {title}
        </summary>
        {children}
      </details>
    )
  }

  const row = (lesson: Lesson, main: boolean, inside: string[]) => (
    <div className={`row${main ? ' main' : ''}${lesson === next?.lesson ? ' next' : ''}`}>
      <button
        type="button"
        id={`done-${lesson.id}`}
        className="tick"
        aria-pressed={watched.has(lesson.id)}
        aria-label={`Done: ${lesson.title}`}
        onClick={(e) => {
          onWatched(lesson.id, e.currentTarget)
          stay(inside)
        }}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2.5 8.5l3.6 3.6L13.5 4" />
        </svg>
      </button>
      <span className={watched.has(lesson.id) ? 'done' : undefined}>
        {lesson.title}
        {lesson.file && (
          <>
            {' '}
            <bdi {...ENGLISH}>(a file to download)</bdi>
          </>
        )}
      </span>
      {main && !arabic && lesson.kind === 'main' && !lesson.file && (
        <button
          type="button"
          id={`tried-${lesson.id}`}
          className="tried"
          aria-pressed={tried.has(lesson.id)}
          aria-label={`Tried it: ${lesson.title}`}
          onClick={(e) => onTried(lesson.id, e.currentTarget)}
        >
          Tried it
        </button>
      )}
      {lesson.url && (
        <a href={lesson.url} target="_blank" rel="noreferrer" aria-label={`Open ${lesson.title}`}>
          Open
        </a>
      )}
    </div>
  )

  return (
    <section className={`lessons ${id}`} aria-label="All lessons">
      <div className="row-title" {...language}>
        <h2 ref={headingRef} tabIndex={-1}>
          {COURSES.find((c) => c.id === id)!.name}
        </h2>
        <p {...ENGLISH}>
          {done} of {total} done
        </p>
      </div>
      <div {...language}>
        {course.parts.map((part, i) => (
          <div className="part" key={part.id}>
            {fold(
              part.id,
              part === next?.part,
              'lesson-part',
              <>
                <PartTile id={id} lamp={lit[i]} />
                <span>{part.title}</span>
                <em {...ENGLISH}>
                  {countIn(part.lessons, watched)} of {part.lessons.length}
                </em>
                <i className="arrow" aria-hidden="true" />
              </>,
              <ul>
                {rows(part).map(({ lesson, extras }) => (
                  <li key={lesson.id}>
                    {row(lesson, true, [part.id])}
                    {extras.length > 0 &&
                      fold(
                        `extras of ${lesson.id}`,
                        extras.some((l) => l === next?.lesson),
                        'extras',
                        <bdi {...ENGLISH}>{extrasText(extras)}</bdi>,
                        extras.map((l) => <div key={l.id}>{row(l, false, [part.id, `extras of ${lesson.id}`])}</div>),
                      )}
                  </li>
                ))}
              </ul>,
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
