import { Link } from 'react-router'
import { isoOf } from '../lists/elnaharda/calendar'
import { Cross } from '../lists/elnaharda/components/Cross'
import { Inlay } from '../lists/elnaharda/components/Inlay'
import { episodeOn, MONTHS, videosOf } from '../lists/elnaharda/model'
import { ar, dateText, minutesOf } from '../lists/elnaharda/text'
import { useToday } from '../lists/elnaharda/useToday'

const todayText = (minutes: number[]) =>
  minutes.length > 1 ? `Today, two episodes: ${minutes.join(' and ')} minutes` : `Today, ${minutes[0]} minutes`

/** Today's story, and this month as a strip of the wooden screen. */
export function ElnahardaCard({ watched }: { watched: ReadonlySet<string> }) {
  const today = useToday()
  const month = MONTHS[today.month - 1]
  const episode = episodeOn(today)
  return (
    <article className="show naharda">
      <div className="words">
        <h3 lang="ar">النهاردة</h3>
        <p className="what">A story for every day of the Coptic year, with Father Angelos Girgis.</p>
        <p className="next">
          <b>{episode ? todayText(videosOf(episode).map((v) => minutesOf(v.seconds))) : 'No story today'}</b>
          {episode?.names.length ? (
            <span lang="ar" dir="rtl">
              {episode.names[0]}
            </span>
          ) : (
            !episode && 'This day comes once in four years.'
          )}
        </p>
        <Inlay
          days={month.days.map((d) => watched.has(d.id))}
          today={today.day - 1}
          cols={Math.min(15, month.days.length)}
        />
        <Link className="open" to="/elnaharda">
          Open <bdi lang="ar">النهاردة</bdi>
        </Link>
      </div>
      <div className="arch" lang="ar" dir="rtl">
        <div>
          <Cross />
          <p className={today.month === 13 ? 'low' : undefined}>
            <span>{ar(today.day)}</span> {month.name}
          </p>
          <small>{dateText(isoOf(today))}</small>
        </div>
      </div>
    </article>
  )
}
