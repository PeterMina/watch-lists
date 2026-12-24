import type { CourseId, Lamp } from '../model'

/** A small picture of the room beside each part: dark, half lit, or lit when the part is done. */
export function PartTile({ id, lamp }: { id: CourseId; lamp: Lamp }) {
  return (
    <svg className={`tile ${lamp}`} viewBox="0 0 76 48" aria-hidden="true">
      {id === 'stage' ? (
        <>
          <rect width="76" height="48" fill="#121213" />
          <path d="M8 0v48M22 0v48M54 0v48M68 0v48" stroke="#232326" strokeWidth="5" />
          <path className="light" d="M32 0h12l14 48H18z" />
          <path className="thing" d="M37 24h2v16h-2zM32 40h12v2.5H32z" />
          <rect className="thing" x="34" y="12" width="8" height="13" rx="4" />
        </>
      ) : (
        <>
          <rect className="screen" width="76" height="48" />
          <path className="thing" d="M32 15l16 9-16 9z" />
          {lamp === 'half' && <path d="M0 45h30" stroke="#e33b30" strokeWidth="6" />}
        </>
      )}
    </svg>
  )
}
