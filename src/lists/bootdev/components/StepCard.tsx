import type { ChangeEvent } from 'react'
import { countText, doneIn, shortKind, type Step } from '../model'
import { Emblem } from './Emblem'
import { Icon } from './Icon'

interface Props {
  step: Step
  watched: ReadonlySet<string>
  /** You are here */
  now: boolean
  /** On a phone the cards fold; on a computer the ones on the path are always open. */
  folds: boolean
  open: boolean
  onToggle: (step: Step) => void
  onTick: (e: ChangeEvent<HTMLInputElement>, id: string) => void
}

export function StepCard({ step, watched, now, folds, open, onToggle, onTick }: Props) {
  const done = doneIn(step, watched)
  const count = countText(step, done)
  const title = step.number ? `${step.number}. ${step.name}` : step.name
  /** The other courses are in groups, each with a heading of its own */
  const Heading = step.number ? 'h3' : 'h4'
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
    <li
      className={`card${now ? ' now' : ''}${done === step.items.length ? ' done' : ''}${folds ? ' fold' : ''}${open ? ' open' : ''}`}
      id={`step-${step.id}`}
      tabIndex={-1}
    >
      <Emblem id={step.id} />
      <div>
        <p className="kind">
          <Icon name={step.kind === 'Course' ? 'book' : 'projects'} />
          <span>
            {step.kind}
            {folds && `, ${count.replace(' chapters', '')}`}
          </span>
          {done === step.items.length ? <b>Done</b> : now && <b>You are here</b>}
        </p>
        <Heading>
          {folds ? (
            <button type="button" aria-expanded={open} onClick={() => onToggle(step)}>
              {title}
            </button>
          ) : (
            title
          )}
        </Heading>
        {!folds && chapters}
      </div>
      {folds && chapters}
      <div className="foot">
        <div className="meter">
          <i aria-hidden="true">
            <i style={{ width: `${(100 * done) / step.items.length}%` }} />
          </i>
          <span>{count}</span>
        </div>
        <a className="pill" href={step.url} target="_blank" rel="noreferrer">
          Enter {shortKind(step)}
        </a>
      </div>
    </li>
  )
}
