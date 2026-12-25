import type { Task as TaskOf } from '../draft'
import { Tally } from './Tally'

/** One thing to do today. The whole line is a button: every tap is a chalk mark for one set. */
export function Task({ task, done, onMark }: { task: TaskOf; done: number; onMark: (done: number) => void }) {
  const { text, sub, n } = task
  const full = done >= n
  return (
    <div className={full ? 'do full' : 'do'} style={{ '--n': n } as React.CSSProperties}>
      <button
        type="button"
        className="add"
        aria-label={`${text}, ${done} of ${n} done${full ? '' : '. Add one'}`}
        onClick={() => !full && onMark(done + 1)}
      >
        <span>
          <b>{text}</b>
          {sub && <small>{sub}</small>}
        </span>
        <Tally n={done} of={n} />
      </button>
      {done > 0 && (
        <button
          type="button"
          className="less"
          aria-label={`Take one mark off ${text}`}
          onClick={() => onMark(done - 1)}
        >
          Undo
        </button>
      )}
    </div>
  )
}
