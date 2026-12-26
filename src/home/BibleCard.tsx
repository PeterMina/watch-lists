import { Link } from 'react-router'
import { bookOf } from '../lists/bible/model'
import type { bibleSummary } from '../lists/bible/state'

/** Where the small shelves end: after the history books, the other old ones, and the New Testament */
const SHELVES = [19, 46, 73]

interface Props {
  bible: ReturnType<typeof bibleSummary>
}

/** The Bible as three small shelves: a book gets its colour as I watch it. */
export function BibleCard({ bible: { next, done, total, books } }: Props) {
  return (
    <article className="show bible">
      <div>
        <h3 lang="ar">الكتاب المقدس</h3>
        <p className="what">The whole Bible, chapter by chapter, with Father Luka Maher.</p>
        {done ? (
          <p className="next">
            <b>{next ? 'Next up' : 'All done'}</b>
            {next && (
              <span lang="ar" dir="rtl">
                {next}
              </span>
            )}
          </p>
        ) : (
          <p className="next">Nothing ticked yet.</p>
        )}
        <p className="count">
          {done} of {total} episodes watched
        </p>
        <Link className="open" to="/holy-bible">
          Open <bdi lang="ar">الكتاب المقدس</bdi>
        </Link>
      </div>
      <div className="spines" aria-hidden="true" dir="rtl">
        {SHELVES.map((end, i) => (
          <span key={end}>
            {books.slice(SHELVES[i - 1] ?? 0, end).map(({ n, part }) => {
              const { chapters, group } = bookOf(n)
              return (
                <i
                  key={n}
                  className={[group.cloth, part === 1 ? 'done' : part ? 'some' : ''].join(' ').trim()}
                  style={{
                    flexGrow: 7 + Math.min(chapters, 80) * 0.12,
                    height: 60 + ((chapters * 11 + n * 5) % 14),
                    ...(part > 0 && part < 1 && { backgroundSize: `100% ${(100 * part).toFixed(0)}%, auto` }),
                  }}
                />
              )
            })}
          </span>
        ))}
      </div>
    </article>
  )
}
