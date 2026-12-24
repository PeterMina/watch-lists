import { useRef } from 'react'
import { COURSES, countIn, nextLesson, progress, VIDEOS, type CourseLessons } from '../model'
import { OpenCourse } from './OpenCourse'

const { name, by, about } = COURSES[1]

interface Props {
  /** Without it (a visitor, or before my lessons are here) the screen is empty and the note shows. */
  course?: CourseLessons
  note: string
  watched: ReadonlySet<string>
  /** How many videos I posted */
  posted: number
  onPosted: () => void
  onTakeBack: () => void
  onList: () => void
}

/** Abo Zaid's course is a video player: a piece of the bar for each chapter, and a frame for each video I post. */
export function FilmPanel({ course, note, watched, posted, onPosted, onTakeBack, onList }: Props) {
  const postButton = useRef<HTMLButtonElement>(null)
  const next = course && nextLesson(course, watched)
  const { done, total } = course ? progress(course, watched) : { done: 0, total: 0 }

  const takeBack = () => {
    onTakeBack()
    if (posted === 1) postButton.current?.focus({ preventScroll: true }) // this button goes away
  }

  return (
    <section className={`course film${course ? '' : ' dark'}`} aria-label="Content creation masterclass">
      <h2 lang="ar" dir="rtl">
        {name}
      </h2>
      <p className="by">
        {by}. {about}
      </p>
      {course ? (
        <>
          <div className="screen">
            <div className="now" lang="ar" dir="rtl">
              {next ? (
                <>
                  <small>الدرس التالي</small>
                  <b>{next.lesson.title}</b>
                  <p>{next.part.title}</p>
                </>
              ) : (
                <b>خلصت الكورس</b>
              )}
            </div>
            <div className="bar" aria-hidden="true">
              {course.parts.map((p) => (
                <i key={p.id} style={{ flex: p.lessons.length }}>
                  <s style={{ width: `${(100 * countIn(p.lessons, watched)) / p.lessons.length}%` }} />
                </i>
              ))}
            </div>
            <div className="time">
              <span>
                Chapter {next ? course.parts.indexOf(next.part) + 1 : course.parts.length} of {course.parts.length}
              </span>
              <span aria-hidden="true">
                {done} / {total}
              </span>
            </div>
          </div>
          <div className="videos">
            <div className="row-title">
              <h3>My first {VIDEOS} videos</h3>
              <span role="status">
                {posted} of {VIDEOS} posted
              </span>
            </div>
            <div className="frames" aria-hidden="true">
              {Array.from({ length: VIDEOS }, (_, i) => (
                <i key={i} className={i < posted ? 'on' : undefined} />
              ))}
            </div>
            <button type="button" className="posted" ref={postButton} onClick={onPosted} disabled={posted >= VIDEOS}>
              I posted a video
            </button>
            {posted > 0 && (
              <button type="button" className="all" onClick={takeBack}>
                Take one back
              </button>
            )}
          </div>
          <div className="foot">
            <OpenCourse course={course} lesson={next?.lesson} />
            <button type="button" className="all" onClick={onList}>
              See all lessons
            </button>
            <p className="n">
              {done} of {total} lessons done
            </p>
          </div>
        </>
      ) : (
        <div className="screen">
          <p className="now note">{note}</p>
        </div>
      )}
    </section>
  )
}
