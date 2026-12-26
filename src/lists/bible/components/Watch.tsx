import { minutesText } from '../../../shared/arabic'
import { videoLink, type Episode, type Place } from '../model'
import { episodeName, PARTS } from '../text'
import { Cross } from './Cross'

/** The big buttons to an episode's video. A chapter in two parts has two. */
export const WatchLinks = ({ episode }: { episode: Episode }) =>
  episode.videos.map((v, i, { length }) => (
    <a key={v.video} className="go" href={videoLink(v)} target="_blank" rel="noreferrer">
      {length > 1 ? `شوف الجزء ${PARTS[i]}` : 'شوف'} <small>{minutesText(v.seconds)}</small>
    </a>
  ))

/** The small play buttons beside a tick, in a list of episodes. */
export const PlayLinks = ({ book, episode }: Place) =>
  episode.videos.map((v, i, { length }) => (
    <a
      key={v.video}
      className="play"
      href={videoLink(v)}
      target="_blank"
      rel="noreferrer"
      aria-label={`شوف ${episodeName(book, episode)}، ${length > 1 ? `الجزء ${PARTS[i]}، ` : ''}${minutesText(v.seconds)}`}
    >
      <i />
    </a>
  ))

/**
 * Ticks what's next. Then something else is next, so it's a button that never looks ticked, and the second
 * tap of a double tap would tick a chapter I haven't watched.
 */
export const Seen = ({ onTick }: { onTick: () => void }) => (
  <button type="button" className="seen" onClick={(click) => click.detail < 2 && onTick()}>
    <span className="box">
      <Cross />
    </span>
    شفته
  </button>
)
