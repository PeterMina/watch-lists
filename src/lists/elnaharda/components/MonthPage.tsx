import type { Ref } from 'react'
import type { CopticDay } from '../calendar'
import { countIn, datesOf, DAYS, movingDates, videoLink, videosOf, type Episode, type Month } from '../model'
import { ar, dateText, lengthsText, minutesText, NO_NAMES, WHICH } from '../text'
import { Tick } from './Inlay'

interface Props {
  month: Month
  today: CopticDay
  watched: ReadonlySet<string>
  onTick: (id: string) => void
  headingRef: Ref<HTMLHeadingElement>
}

/** A page of the book: every day of one month, and under it the days that have no place of their own. */
export function MonthPage({ month, today, watched, onTick, headingRef }: Props) {
  const dates = datesOf(today.year, month.number)
  const row = (e: Episode, name: string) => (
    <>
      <span className="links">
        {videosOf(e).map((v, i, { length }) => (
          <a
            key={v.video}
            href={videoLink(v)}
            target="_blank"
            rel="noreferrer"
            aria-label={length > 1 ? `شوف الحلقة ${WHICH[i]}، ${name}` : `شوف حلقة ${name}`}
          >
            {length > 1 ? WHICH[i] : 'شوف'}
          </a>
        ))}
      </span>
      <Tick watched={watched.has(e.id)} onTick={() => onTick(e.id)} label={`شفت حلقة ${name}`} />
    </>
  )

  return (
    <>
      <section aria-labelledby="month-title">
        <div className="title">
          <h2 id="month-title" ref={headingRef} tabIndex={-1}>
            {month.name}
          </h2>
          <i lang="cop">{month.coptic}</i>
          <p>
            شفت {ar(countIn(month.days, watched))} من {ar(month.days.length)}، و{ar(countIn(DAYS, watched))} من{' '}
            {ar(DAYS.length)} في السنة كلها
          </p>
        </div>
        <ol className="days">
          {month.days.map((d) => {
            const now = month.number === today.month && d.day === today.day
            return (
              <li
                key={d.id}
                className={[now && 'now', d.feast && 'feast'].filter(Boolean).join(' ') || undefined}
                aria-current={now ? 'date' : undefined}
              >
                <span className="number">{ar(d.day)}</span>
                <span className="names">
                  {d.names.map((n) => (
                    <span key={n}>{n}</span>
                  ))}
                  {!d.names.length && <small>{NO_NAMES}</small>}
                </span>
                <span className="when">
                  {now ? 'النهاردة' : dateText(dates[d.day - 1])}، {lengthsText(videosOf(d))}
                </span>
                {row(d, `${ar(d.day)} ${month.name}`)}
              </li>
            )
          })}
        </ol>
      </section>
      <section aria-labelledby="moving-title">
        <h2 id="moving-title" className="small">
          أيام بتتحرك في السنة القبطية
        </h2>
        <p>مواعيدها بتتحسب من عيد القيامة، إلا رأس السنة الميلادية.</p>
        <ul className="days moving">
          {movingDates(today.year).map((e) => (
            <li key={e.id}>
              <span className="names">{e.name}</span>
              <span className="when">
                {dateText(e.date)}، {minutesText(e.seconds)}
              </span>
              {row(e, e.name)}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
