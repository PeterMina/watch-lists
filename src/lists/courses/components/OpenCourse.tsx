import type { CourseLessons, Lesson } from '../model'

/** The big button: the next lesson's own page, or the course when the lesson has none. */
export function OpenCourse({ course, lesson }: { course: CourseLessons; lesson?: Lesson }) {
  const url = lesson?.url || course.url
  if (!url) return null
  return (
    <a className="go" href={url} target="_blank" rel="noreferrer">
      {lesson?.url ? 'Open this lesson' : 'Open the course'}
    </a>
  )
}
