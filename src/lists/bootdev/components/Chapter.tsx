import { useState, type ChangeEvent } from 'react'
import { useHold } from '../../../shared/useHold'
import { lessonsDone, type Item, type Marks } from '../model'

export interface TickHandlers {
  onTick: (e: ChangeEvent<HTMLInputElement>, id: string) => void
  onLesson: (e: ChangeEvent<HTMLInputElement>, item: Item, id: string) => void
}

interface Props extends TickHandlers {
  item: Item
  /** "Ch 3. Arenas" */
  label: string
  marks: Marks
  /** You are in this chapter: its lessons are open */
  now: boolean
}

/** A chapter to tick, with its lessons folded inside. */
export function Chapter({ item, label, marks, now, onTick, onLesson }: Props) {
  /** Opened or closed by you; until then only the chapter you're in is open. */
  const [chosen, setChosen] = useState<boolean | null>(null)
  const open = chosen ?? now
  const hold = useHold()
  const { lessons } = item
  const done = lessonsDone(item, marks)
  const whole = marks.watched.has(item.id)
  return (
    <li className={open ? 'open' : undefined}>
      <div className="ch">
        <label>
          <input type="checkbox" id={`tick-${item.id}`} checked={whole} onChange={(e) => onTick(e, item.id)} />
          {label}
        </label>
        {lessons.length > 0 && (
          <button
            type="button"
            className={done ? 'some' : undefined}
            aria-expanded={open}
            aria-label={`Lessons in ${item.name}: ${done} of ${lessons.length} done`}
            id={`open-${item.id}`}
            onClick={(e) => {
              hold(e.currentTarget)
              setChosen(!open)
            }}
          >
            {done}/{lessons.length}
          </button>
        )}
      </div>
      {open && lessons.length > 0 && (
        <div className="lessons">
          <p aria-hidden="true">{item.name}</p>
          <ol aria-label={`Lessons in ${item.name}`}>
            {lessons.map((l, i) => (
              <li key={l.id}>
                <label>
                  <input
                    type="checkbox"
                    id={`lesson-${l.id}`}
                    checked={whole || marks.lessons.has(l.id)}
                    onChange={(e) => {
                      setChosen(true) // it stays open under your finger, also when this was its last lesson
                      onLesson(e, item, l.id)
                    }}
                  />
                  {i + 1}. {l.name}
                </label>
              </li>
            ))}
          </ol>
        </div>
      )}
    </li>
  )
}
