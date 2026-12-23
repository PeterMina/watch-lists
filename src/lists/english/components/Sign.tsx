import { videoLink, type EnglishProgress, type Lesson } from '../model'
import { englishList } from '../state'
import { nextLine } from '../text'
import { Cover } from './Cover'

interface Props {
  p: EnglishProgress
  onWatched: (l: Lesson) => void
  onShow: () => void
}

/** The cinema sign at the top: what's next, with its cover. */
export function Sign({ p, onWatched, onShow }: Props) {
  const { next, finished } = p
  const cover = next?.lesson ?? (finished ?? englishList.groups[0]).lessons[0]
  return (
    <header className="sign">
      <div className="board">
        <div className="letters">
          <h1>English Log</h1>
          <section aria-label="Next up">
            {next ? (
              <>
                <h2>Next up: {next.group.name}</h2>
                <p>{nextLine(next)}</p>
                <div className="actions">
                  <a className="btn main" href={videoLink(next.lesson)} target="_blank" rel="noreferrer">
                    Watch on YouTube
                  </a>
                  <button type="button" className="btn" onClick={() => onWatched(next.lesson)}>
                    Watched it
                  </button>
                </div>
                <div className="actions more">
                  <button type="button" className="link" onClick={onShow}>
                    Show in list
                  </button>
                  {next.lesson.app && (
                    <a className="link" href={next.lesson.app} target="_blank" rel="noreferrer">
                      Practice in the RealLife app
                    </a>
                  )}
                </div>
              </>
            ) : p.done === p.total ? (
              <>
                <h2>All done</h2>
                <p>You've watched every lesson in the list.</p>
              </>
            ) : (
              <>
                <h2>Pick a movie or series</h2>
                <p>
                  {finished
                    ? `You finished ${finished.name}. Pick what to watch next below.`
                    : `${englishList.total} RealLife English lessons from ${englishList.groups.length} movies and series. Tick one below and the page keeps your place.`}
                </p>
              </>
            )}
          </section>
        </div>
        <div className="still">
          <Cover key={cover.id} id={cover.id} big />
        </div>
      </div>
    </header>
  )
}
