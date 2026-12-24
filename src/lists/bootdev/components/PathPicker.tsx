import type { MouseEvent } from 'react'
import { isFinished, sizeOf, type PathId } from '../model'
import { bootdevPaths } from '../state'
import { Icon } from './Icon'

interface Props {
  watched: ReadonlySet<string>
  chosen: PathId
  onChoose: (e: MouseEvent<HTMLButtonElement>, id: PathId) => void
}

/** The learning paths of Boot.dev. The one you choose is the one the gate, Next up and the numbers follow. */
export const PathPicker = ({ watched, chosen, onChoose }: Props) => (
  <ul className="paths" aria-label="Learning paths">
    {bootdevPaths.map((path) => (
      <li key={path.id}>
        <button
          type="button"
          id={`path-${path.id}`}
          aria-pressed={path.id === chosen}
          onClick={(e) => onChoose(e, path.id)}
        >
          <Icon name={path.icon} />
          <b>{path.name}</b>
          <span>{sizeOf(path)}</span>
          <span>
            {path.steps.filter((s) => isFinished(s, watched)).length} of {path.steps.length} done
          </span>
          <em>{path.id === chosen ? 'Your path' : 'Follow this path'}</em>
        </button>
      </li>
    ))}
  </ul>
)
