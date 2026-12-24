import { useRef } from 'react'
import { VIDEOS } from '../model'

const TEN = 10
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** My first 100 videos, ten at a time, on a strip of film. This is where both courses meet. */
export function VideoStrip({
  posted,
  onPosted,
  onTakeBack,
}: {
  posted: readonly string[]
  onPosted: () => void
  onTakeBack: () => void
}) {
  const postButton = useRef<HTMLButtonElement>(null)
  /** The ten with the last video in it: a full strip stays until the next one is posted. */
  const from = Math.floor(Math.max(posted.length - 1, 0) / TEN) * TEN
  const takeBack = () => {
    onTakeBack()
    if (posted.length === 1) postButton.current?.focus({ preventScroll: true }) // this button goes away
  }
  return (
    <section className="videos" aria-label={`My first ${VIDEOS} videos`}>
      <div className="videos-in">
        <div className="tally">
          <h2>My first {VIDEOS} videos</h2>
          <p role="status">
            <b>{posted.length}</b> of {VIDEOS} posted
          </p>
        </div>
        <div className="posting">
          {posted.length > 0 && (
            <button type="button" className="all" onClick={takeBack}>
              Take one back
            </button>
          )}
          <button
            type="button"
            className="posted"
            ref={postButton}
            onClick={onPosted}
            disabled={posted.length >= VIDEOS}
          >
            I posted a video
          </button>
        </div>
      </div>
      <ol className="strip" aria-label={`Videos ${from + 1} to ${from + TEN}`}>
        {Array.from({ length: TEN }, (_, i) => from + i).map((n) => (
          <li key={n} className={n < posted.length ? 'on' : n === posted.length ? 'up' : undefined}>
            <b>{n + 1}</b> {n < posted.length && <span>{day(posted[n])}</span>}
          </li>
        ))}
      </ol>
    </section>
  )
}
