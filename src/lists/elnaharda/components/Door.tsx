import { useRef, type ReactNode } from 'react'
import { daysBetween, isoOf, shift, type CopticDay } from '../calendar'
import { alsoOn, episodeOn, MONTHS, videoLink, videosOf, type Episode } from '../model'
import { ar, dateText, minutesText, nearText, NO_NAMES, WHICH } from '../text'
import { Cross } from './Cross'
import { Tick } from './Inlay'

const nameOf = ({ month, day }: CopticDay) => `${ar(day)} ${MONTHS[month - 1].name}`

interface Props {
  today: CopticDay
  /** The day in the door */
  day: CopticDay
  /** Another day was picked, or this one's episode was opened */
  onStay: (day: CopticDay) => void
  onToday: () => void
  watched: ReadonlySet<string>
  onTick: (id: string) => void
}

/** The door in the middle of the screen: one day, its saints and its episode. It opens on today. */
export function Door({ today, day, onStay, onToday, watched, onTick }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const away = daysBetween(today, day)
  const name = nameOf(day)
  const episode = episodeOn(day)
  const also = alsoOn(day)
  const near = nearText(away)

  const tick = (e: Episode, of: string, words?: string) => (
    <Tick
      watched={watched.has(e.id)}
      onTick={() => onTick(e.id)}
      label={words ? `${words}، حلقة ${of}` : `شفت حلقة ${of}`}
    >
      {words}
    </Tick>
  )
  const step = (by: number): ReactNode => {
    const there = shift(day, by)
    const word = nearText(away + by)
    return (
      <button type="button" onClick={() => (away + by ? onStay(there) : onToday())}>
        {word ? `${word}، ${nameOf(there)}` : nameOf(there)}
      </button>
    )
  }

  const backToToday = () => {
    onToday()
    heading.current?.focus({ preventScroll: true }) // the button goes away
  }

  return (
    <div className="frame">
      <section className="curtain" aria-labelledby="door-day">
        <Cross />
        <h1>النهاردة</h1>
        <div className="which" aria-live="polite">
          <h2 className={day.month === 13 ? 'date low' : 'date'} id="door-day" ref={heading} tabIndex={-1}>
            <span>{ar(day.day)}</span> {MONTHS[day.month - 1].name}
          </h2>
          <p className="everyday">
            {near && away !== 0 && `${near}، `}
            {dateText(isoOf(day))}، سنة {ar(day.year)} للشهداء
          </p>
        </div>
        {episode ? (
          <>
            {episode.names.length ? (
              <ul className={episode.names.length > 3 ? 'saints many' : 'saints'}>
                {episode.names.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            ) : (
              <p className="none">{NO_NAMES}</p>
            )}
            <div className="watch">
              {videosOf(episode).map((v, i, { length }) => (
                <a
                  key={v.video}
                  className="go"
                  href={videoLink(v)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => onStay(day)}
                >
                  <svg viewBox="0 0 12 14" aria-hidden="true">
                    <path d="M0 0 12 7 0 14Z" />
                  </svg>
                  {length > 1 ? `الحلقة ${WHICH[i]}` : 'شوف الحلقة'} <small>{minutesText(v.seconds)}</small>
                </a>
              ))}
            </div>
            {tick(episode, name, 'شفتها')}
          </>
        ) : (
          <p className="none">اليوم ده بييجي مرة كل أربع سنين، ومالوش حلقة.</p>
        )}
        {also.map((e) => (
          <p className="also" key={e.id}>
            <a href={videoLink(e)} target="_blank" rel="noreferrer" onClick={() => onStay(day)}>
              وكمان {e.name}
            </a>
            {tick(e, e.name)}
          </p>
        ))}
        <div className="steps">
          {step(-1)}
          {Math.abs(away) > 1 && (
            <button type="button" onClick={backToToday}>
              ارجع للنهاردة
            </button>
          )}
          {step(1)}
        </div>
      </section>
    </div>
  )
}
