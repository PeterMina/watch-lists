import type { ChangeEvent } from 'react'
import { countText, doneIn, shortKind, type Step } from '../model'
import { Gem } from './Gem'

/** A book for a course, tools for a project. */
const KindIcon = ({ step }: { step: Step }) => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path
      d={
        step.kind === 'Course'
          ? 'M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v13'
          : 'M4 20 15 9M13 7l4 4 3-3-4-4zM5 4l4 4M4 9l5-5M15 15l5 5'
      }
    />
  </svg>
)

interface Props {
  step: Step
  watched: ReadonlySet<string>
  /** You are here */
  now: boolean
  /** On a phone the cards fold; on a computer they're always open. */
  folds: boolean
  open: boolean
  onToggle: (id: string) => void
  onTick: (e: ChangeEvent<HTMLInputElement>, id: string) => void
}

export function StepCard({ step, watched, now, folds, open, onToggle, onTick }: Props) {
  const done = doneIn(step, watched)
  const count = countText(step, done)
  const title = `${step.number}. ${step.name}`
  const chapters = (
    <ul className="chs">
      {step.items.map((item, i) => (
        <li key={item.id}>
          <label>
            <input
              type="checkbox"
              id={`tick-${item.id}`}
              checked={watched.has(item.id)}
              onChange={(e) => onTick(e, item.id)}
            />
            {step.own ? item.name : `Ch ${i + 1}. ${item.name}`}
          </label>
        </li>
      ))}
    </ul>
  )
  return (
    <li className={`card${now ? ' now' : ''}${open ? ' open' : ''}`} id={`step-${step.id}`} tabIndex={-1}>
      <Gem fill={done / step.items.length} />
      <div>
        <p className="kind">
          <KindIcon step={step} />
          <span>
            {step.kind}
            {folds && `, ${count.replace(' chapters', '')}`}
          </span>
          {done === step.items.length ? <b>Done</b> : now && <b>You are here</b>}
        </p>
        <h3>
          {folds ? (
            <button type="button" aria-expanded={open} onClick={() => onToggle(step.id)}>
              {title}
            </button>
          ) : (
            title
          )}
        </h3>
        {!folds && chapters}
      </div>
      {folds && chapters}
      <div className="foot">
        <span>{count}</span>
        <a className="pill" href={step.url} target="_blank" rel="noreferrer">
          Enter {shortKind(step)}
        </a>
      </div>
    </li>
  )
}
