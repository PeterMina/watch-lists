import type { WeekDay } from './model'
import './week.css'

/** A slice for each of the last seven days, and beside them how many had something, or what `say` says. */
export function Week({ days, say }: { days: WeekDay[]; say?: string }) {
  return (
    <p className="week">
      <svg viewBox="0 0 100 24" aria-hidden="true">
        {days.map((d, i) => (
          // a missed day is low, so it looks missed without colours too
          <polygon
            key={i}
            className={d}
            transform={`translate(${i * 14} 0)`}
            points={d === 'no' ? '1.4,20 11.4,20 11,23 1,23' : '4,1 14,1 11,23 1,23'}
          />
        ))}
      </svg>
      {say ?? `${days.filter((d) => d === 'yes').length} of the last ${days.length} days`}
    </p>
  )
}
