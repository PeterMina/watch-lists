import { COURSES, countIn, lamps, lessonsOf, nextLesson, progress, type CourseLessons, type Lamp } from '../model'
import { OpenCourse } from './OpenCourse'
import { Rig } from './Rig'
import { lampAt } from './rigPlaces'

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
  return (
    <section className={`course stage${course ? '' : ' dark'}`} aria-label={name}>
      <h2>{name}</h2>
      <p className="by">
        {by}. {about}
      </p>
      {course ? (
        <>
          <Rig
            lamps={rig}
            label={`${rig.filter((l) => l === 'on').length} of ${rig.length} lamps lit, one for each part of the course`}
          />
          <Lit course={course} rig={rig} watched={watched} tried={tried} onList={onList} />
        </>
      ) : (
        <>
          <Rig lamps={rig} />
          <p className="now note">{note}</p>
        </>
      )}
    </section>
  )
}

function Lit({
  course,
  rig,
  watched,
  tried,
  onList,
}: Omit<Props, 'note' | 'course'> & { course: CourseLessons; rig: Lamp[] }) {
  const next = nextLesson(course, watched)
  const { done, total } = progress(course, watched)
  return (
    <div className="lit">
      <svg className="beams" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="beam-on" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#e4b73f" stopOpacity=".5" />
            <stop offset="1" stopColor="#e4b73f" stopOpacity=".05" />
          </linearGradient>
          <linearGradient id="beam-half" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#e4b73f" stopOpacity=".26" />
            <stop offset="1" stopColor="#e4b73f" stopOpacity=".03" />
          </linearGradient>
        </defs>
        {rig.map((lamp, i) => {
          if (lamp === 'off') return null
          const { lens } = lampAt(i, rig.length)
          const [right, left] = lamp === 'on' ? [74, 26] : [70, 30]
          return (
            <polygon
              key={i}
              points={`${lens - 1.9},0 ${lens + 1.9},0 ${right},100 ${left},100`}
              fill={`url(#beam-${lamp})`}
            />
          )
        })}
      </svg>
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
        <p className="n">
          {done} of {total} lessons done, {countIn(lessonsOf(course), tried)} tried
        </p>
      </div>
    </div>
  )
}
