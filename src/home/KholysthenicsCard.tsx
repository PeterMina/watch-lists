import { Link } from 'react-router'
import { Hang } from '../lists/kholysthenics/components/Plates'
import type { KholysthenicsSummary } from '../lists/kholysthenics/state'
import { plural } from '../shared/format'

/** My training: the next session, and a mark for every session of the block. `mine` is only filled for me. */
export function KholysthenicsCard({ mine }: { mine: KholysthenicsSummary | null }) {
  return (
    <article className="show kholy">
      <h3>Kholysthenics</h3>
      <p className="what">My weighted calisthenics log.</p>
      {mine && (
        <>
          {mine.total > 0 && (
            <>
              <p className="next">
                <b>{mine.next ? 'Next up' : 'Block done'}</b>
                {mine.next ?? 'Time to plan the next one in the app.'}
              </p>
              <div className="meter" aria-hidden="true">
                {mine.block.map((status, i) => (
                  <i key={i} className={status} />
                ))}
              </div>
            </>
          )}
          <p className="count">
            {mine.total > 0
              ? `${mine.done} of ${mine.total} sessions done in this block, ${mine.all} since ${mine.since}`
              : `${plural(mine.all, 'session')} since ${mine.since}`}
          </p>
        </>
      )}
      <Link className="open" to="/kholysthenics">
        Open Kholysthenics
      </Link>
      <Hang kg={mine?.kg || 20} drop={215} />
    </article>
  )
}
