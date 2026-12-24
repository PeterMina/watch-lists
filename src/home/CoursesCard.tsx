import { Link } from 'react-router'
import { Beams } from '../lists/courses/components/Beams'
import { Rig } from '../lists/courses/components/Rig'
import { StageScene } from '../lists/courses/components/StageScene'
import { StudioScene } from '../lists/courses/components/StudioScene'
import { COURSES, type Lamp } from '../lists/courses/model'
import type { CourseSummary } from '../lists/courses/state'

/** What a visitor sees. How many there are says nothing about the course. */
const DARK: Lamp[] = Array(8).fill('off')

/** The courses I bought. `mine` has lesson names in it, so the home page only fills it for me. */
export function CoursesCard({ mine }: { mine: CourseSummary[] }) {
  const lamps = mine.find((c) => c.id === 'stage')?.lamps
  return (
    <article className="show courses">
      <div className="title">
        <h3>My Courses</h3>
        <p className="what">Two courses I'm working through, lesson by lesson.</p>
      </div>
      <div className="both">
        {COURSES.map(({ id, name, by }) => {
          const course = mine.find((c) => c.id === id)
          const arabic = id === 'film' ? { lang: 'ar', dir: 'rtl' } : {}
          return (
            <div className={`${id}${course ? '' : ' dark'}`} key={id}>
              {id === 'stage' && <Rig lamps={lamps ?? DARK} />}
              {id === 'stage' && lamps && <Beams rig={lamps} />}
              <div className="said">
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
              {id === 'stage' ? <StageScene /> : <StudioScene />}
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
