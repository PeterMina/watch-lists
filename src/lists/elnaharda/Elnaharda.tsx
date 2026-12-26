import { useLayoutEffect, useRef, useState } from 'react'
import { ListsNav } from '../../shared/ListsNav'
import { longDay } from '../../shared/format'
import { useStoredState } from '../../shared/storage'
import { TicksFooter } from '../../shared/TicksFooter'
import { usePageSetup } from '../../shared/usePageSetup'
import { Door } from './components/Door'
import { Inlay } from './components/Inlay'
import { Lamps, type Light } from './components/Lamps'
import { MonthPage } from './components/MonthPage'
import { CHECKED, countIn, MONTHS } from './model'
import { emptyState, parseState, readFile, serializeState, STORAGE_KEY, ticksFileOf } from './state'
import { ar } from './text'
import { useDoor, useToday } from './useToday'
import './elnaharda.css'
import './lamps.css'

/** A lamp is lit when you start its month, and bright when you've seen every day of it. */
const light = (seen: number, of: number): Light => (seen === of ? 'on' : seen ? 'half' : 'off')

const ENGLISH = { lang: 'en', dir: 'ltr' }

/** The programme "النهاردة" as the wooden screen of a Coptic church: today in the door, a panel for each month. */
export default function Elnaharda() {
  usePageSetup('النهاردة: حلقة لكل يوم في السنة القبطية', '#241109')
  const [state, setState] = useStoredState(STORAGE_KEY, parseState, serializeState)
  const { watched } = state
  const today = useToday()
  const { day, stayOn, followToday } = useDoor(today)
  /** Another month, picked by hand. Until then it's today's, also when a new month starts. */
  const [picked, setPicked] = useState<number | null>(null)
  const open = picked ?? today.month
  const heading = useRef<HTMLHeadingElement>(null)
  const goToPage = useRef(false)

  useLayoutEffect(() => {
    if (!goToPage.current) return
    goToPage.current = false
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView?.({ behavior: still ? 'instant' : 'smooth', block: 'start' })
  })

  const [, redraw] = useState(0)
  const showMonth = (number: number) => {
    goToPage.current = true
    setPicked(number === today.month ? null : number)
    redraw((n) => n + 1) // also when that month is already the open one
  }

  const tick = (id: string) =>
    setState((s) => {
      const ids = new Set(s.watched)
      if (!ids.delete(id)) ids.add(id)
      return { watched: ids }
    })

  return (
    <div className="elnaharda-page" lang="ar" dir="rtl">
      <div className="wrap" {...ENGLISH}>
        <ListsNav current="elnaharda" />
      </div>
      <main>
        <Lamps months={MONTHS.map((m) => light(countIn(m.days, watched), m.days.length))} />
        <div className="wrap screen">
          <Door today={today} day={day} onStay={stayOn} onToday={followToday} watched={watched} onTick={tick} />
          {MONTHS.map((m) => (
            <button
              key={m.number}
              type="button"
              className={`month m${m.number}`}
              aria-pressed={m.number === open}
              aria-label={`${m.name}، شفت ${ar(countIn(m.days, watched))} من ${ar(m.days.length)}`}
              onClick={() => showMonth(m.number)}
            >
              <Inlay
                days={m.days.map((d) => watched.has(d.id))}
                today={m.number === today.month ? today.day - 1 : undefined}
              />
              <span className="name">
                <b>{m.name}</b>
                <i lang="cop">{m.coptic}</i>
              </span>
            </button>
          ))}
        </div>
        <div className="book">
          <div className="wrap">
            <MonthPage month={MONTHS[open - 1]} today={today} watched={watched} onTick={tick} headingRef={heading} />
          </div>
        </div>
      </main>
      <footer className="log-footer" {...ENGLISH}>
        <div className="wrap">
          <TicksFooter
            listKey={STORAGE_KEY}
            count={watched.size}
            makeFile={() => ticksFileOf(state)}
            readFile={readFile}
            onLoad={(s) => setState(s, { fromFile: true })}
            onClear={() => setState(emptyState)}
          >
            <p className="made">
              The episodes are those of <bdi lang="ar">برنامج النهاردة</bdi> with Father Angelos Girgis, on YouTube, as
              of {longDay(CHECKED)}. The names of each day are the ones written under its video when it first came to
              YouTube, with the spelling tidied.
            </p>
            <p className="made">Made by Peter Mina in December 2026. The programme did not make this page.</p>
          </TicksFooter>
        </div>
      </footer>
    </div>
  )
}
