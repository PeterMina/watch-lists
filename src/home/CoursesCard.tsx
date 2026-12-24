import { Link } from 'react-router'
import { Rig } from '../lists/courses/components/Rig'
import { COURSES, type Lamp } from '../lists/courses/model'
import type { CourseSummary } from '../lists/courses/state'

/** What a visitor sees. How many there are says nothing about the course. */
const DARK: Lamp[] = Array(8).fill('off')

/** The courses I bought. `mine` has lesson names in it, so the home page only fills it for me. */
export function CoursesCard({ mine }: { mine: CourseSummary[] }) {
  const lamps = mine.find((c) => c.id === 'stage')?.lamps ?? DARK
  return (
    <article className="show courses">
      <Rig lamps={lamps} className="on-wide" width={1032} />
      <Rig lamps={lamps} className="on-phone" />
      <h3>My Courses</h3>
      <p className="what">Two courses I'm working through, lesson by lesson.</p>
      <div className="both">
        {COURSES.map(({ id, name, by }) => {
          const course = mine.find((c) => c.id === id)
          const arabic = id === 'film' ? { lang: 'ar', dir: 'rtl' } : {}
          return (
            <div className={id} key={id}>
              <h4 {...arabic}>{name}</h4>
              <p className="by">{by}</p>
              {course && (
                <>
                  <p className="next">
                    <b>{course.next ? 'Next up' : 'All done'}</b>
                    <span {...arabic}>{course.next}</span>
                  </p>
                  <p className="count">
                    {course.done} of {course.total} lessons done
                  </p>
                  <div className="bar" aria-hidden="true">
                    <i style={{ width: `${((100 * course.done) / course.total).toFixed(1)}%` }} />
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>
      <Link className="open" to="/my-courses">
        Open My Courses
      </Link>
    </article>
  )
}
