import { countIn, progress, type CourseLessons } from '../model'

/** How far I am in a course: a piece of the bar for each part, as long as its lessons. */
export function DoneLine({
  course,
  watched,
  also,
}: {
  course: CourseLessons
  watched: ReadonlySet<string>
  /** What stands at the other end of the line */
  also: string
}) {
  const { done, total } = progress(course, watched)
  return (
    <div className="done-line">
      <div className="bar" aria-hidden="true">
        {course.parts.map((p) => (
          <i key={p.id} style={{ flex: p.lessons.length }}>
            <s style={{ width: `${(100 * countIn(p.lessons, watched)) / p.lessons.length}%` }} />
          </i>
        ))}
      </div>
      <p>
        <span>
          {done} of {total} lessons done
        </span>
        <span>{also}</span>
      </p>
    </div>
  )
}
