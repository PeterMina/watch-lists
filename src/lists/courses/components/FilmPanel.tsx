import { COURSES, lessonsOf, nextLesson, type CourseLessons } from '../model'
import { DoneLine } from './DoneLine'
import { OpenCourse } from './OpenCourse'
import { Screens } from './Screens'
import { StudioScene } from './StudioScene'

const { name, by, about } = COURSES[1]

interface Props {
  /** Without it (a visitor, or before my lessons are here) the room is empty and the note shows. */
  course?: CourseLessons
  note: string
  watched: ReadonlySet<string>
  onList: () => void
}

/** Abo Zaid's course is a studio, seen through the camera: a piece of the bar for each chapter. */
export function FilmPanel({ course, note, watched, onList }: Props) {
  const next = course && nextLesson(course, watched)
  const all = course && lessonsOf(course)
  return (
    <section className={`room film${course ? '' : ' dark'}`} aria-label="Content creation masterclass">
      <div className="said">
        <h2 lang="ar" dir="rtl">
          {name}
        </h2>
        <p className="by">
          {by}. {about}
        </p>
        {course ? (
          <>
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
            <div className="foot">
              <OpenCourse course={course} lesson={next?.lesson} />
              <button type="button" className="all" onClick={onList}>
                See all lessons
              </button>
            </div>
          </>
        ) : (
          <p className="note">{note}</p>
        )}
      </div>
      <Screens done={all?.map((l) => watched.has(l.id))} next={next && all?.indexOf(next.lesson)} />
      <StudioScene />
      {course && (
        <DoneLine
          course={course}
          watched={watched}
          also={`Chapter ${next ? course.parts.indexOf(next.part) + 1 : course.parts.length} of ${course.parts.length}`}
        />
      )}
    </section>
  )
}
