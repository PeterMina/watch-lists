import { COURSES, countIn, lamps, lessonsOf, nextLesson, type CourseLessons, type Lamp } from '../model'
import { Beams } from './Beams'
import { Crowd } from './Crowd'
import { DoneLine } from './DoneLine'
import { OpenCourse } from './OpenCourse'
import { Rig } from './Rig'
import { StageScene } from './StageScene'

const { name, by, about } = COURSES[0]
/** What a visitor sees. How many there are says nothing about the course. */
const DARK: Lamp[] = Array(8).fill('off')

interface Props {
  /** Without it (a visitor, or before my lessons are here) the lamps stay dark and the note shows. */
  course?: CourseLessons
  note: string
  watched: ReadonlySet<string>
  tried: ReadonlySet<string>
  onList: () => void
}

/** Vinh Giang's course is a stage. A lamp lights for every part I finish, and the next lesson stands in the light. */
export function StagePanel({ course, note, watched, tried, onList }: Props) {
  const rig = course ? lamps(course, watched) : DARK
  const lit = rig.filter((l) => l === 'on').length
  return (
    <section className={`room stage${course ? '' : ' dark'}`} aria-label={name}>
      <Rig lamps={rig} label={course && `${lit} of ${rig.length} lamps lit, one for each part of the course`} />
      {course && <Beams rig={rig} />}
      <div className="said">
        <h2>{name}</h2>
        <p className="by">
          {by}. {about}
        </p>
        {course ? <Now course={course} watched={watched} onList={onList} /> : <p className="note">{note}</p>}
      </div>
      <StageScene />
      <Crowd done={course && lessonsOf(course).map((l) => watched.has(l.id))} />
      {course && <DoneLine course={course} watched={watched} also={`${countIn(lessonsOf(course), tried)} tried`} />}
    </section>
  )
}

function Now({ course, watched, onList }: { course: CourseLessons; watched: ReadonlySet<string>; onList: () => void }) {
  const next = nextLesson(course, watched)
  return (
    <>
      <div className="now">
        {next ? (
          <>
            <small>Next lesson</small>
            <b>{next.lesson.title}</b>
            <p>{next.part.title}</p>
          </>
        ) : (
          <b>Every lesson is done</b>
        )}
      </div>
      <div className="foot">
        <OpenCourse course={course} lesson={next?.lesson} />
        <button type="button" className="all" onClick={onList}>
          See all lessons
        </button>
      </div>
    </>
  )
}
