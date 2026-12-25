import { useId } from 'react'
import type { SetDone, TrainingLift } from '../training'
import { chainLabel, planWords, plus, verdictWords } from '../words'
import { Hang } from './Plates'

/** The most the buttons go to, for a lift with no top weight of its own */
const MOST = 200

interface Props {
  lift: TrainingLift
  sets: (SetDone | null)[]
  /** The weight on the chain */
  kg: number
  /** The sets of the last time */
  before: SetDone[] | null
  onKg: (kg: number) => void
  onSet: (i: number, reps: number) => void
}

/** A lift: the plates on the chain, the reps of each set, and what they earned. */
export function LiftSets({ lift, sets, kg, before, onKg, onSet }: Props) {
  const id = useId()
  const { name, repMin, repMax, increment = 2.5, maxLoad = MOST, bodyweight } = lift
  const range = Array.from({ length: repMax - repMin + 1 }, (_, i) => repMin + i)
  const [said, small] = verdictWords(lift, sets, before, kg)
  const weight = name.toLowerCase()
  return (
    <section className="part lift" aria-labelledby={id}>
      <h2 id={id}>{name}</h2>
      <p className="how">{planWords(lift, before)}</p>
      {lift.cue && <p className="how">{lift.cue}</p>}
      {!bodyweight && (
        <>
          <Hang kg={kg} drop={150} label={chainLabel(kg)} />
          <div className="weight">
            <button
              type="button"
              aria-label={`Less weight for ${weight}`}
              disabled={kg <= 0}
              onClick={() => onKg(Math.max(0, kg - increment))}
            >
              −
            </button>
            <strong aria-live="polite">{plus(kg)}</strong>
            <button
              type="button"
              aria-label={`More weight for ${weight}`}
              disabled={kg >= maxLoad}
              onClick={() => onKg(Math.min(maxLoad, kg + increment))}
            >
              +
            </button>
          </div>
        </>
      )}
      {sets.map((set, i) => {
        const under = set !== null && set.reps < repMin
        const over = set !== null && set.reps > repMax
        const pad = (text: string | number, says: string, reps: number, on: boolean, kind = '') => (
          <button
            key={says}
            type="button"
            className={kind}
            aria-label={`Set ${i + 1}: ${says}`}
            aria-pressed={on}
            onClick={() => onSet(i, reps)}
          >
            {text}
          </button>
        )
        return (
          <div className="set" key={i}>
            <div className="who">
              <b>Set {i + 1}</b>
              {set && !bodyweight && <small>{plus(set.kg)}</small>}
            </div>
            <div className="pads" style={{ '--pads': range.length > 5 ? 6 : range.length + 2 } as React.CSSProperties}>
              {under
                ? pad(set.reps, `${set.reps}, tap for one less`, Math.max(0, set.reps - 1), true, 'under')
                : repMin > 0 && pad('Less', `less than ${repMin}`, repMin - 1, false, 'word')}
              {range.map((reps) => pad(reps, `${reps}`, reps, set?.reps === reps, reps === repMax ? 'goal' : ''))}
              {over
                ? pad(set.reps, `${set.reps}, tap for one more`, set.reps + 1, true, 'goal')
                : pad('More', `more than ${repMax}`, repMax + 1, false, 'word')}
            </div>
          </div>
        )
      })}
      <p className="verdict" aria-live="polite">
        {said}
        {small && <small>{small}</small>}
      </p>
    </section>
  )
}
