import { videoLink, type EnglishProgress, type Lesson } from '../model'
import { englishList } from '../state'
import { nextLine } from '../text'
import { Cover } from './Cover'
import '../room.css'

interface Props {
  p: EnglishProgress
  onWatched: (l: Lesson) => void
  onShow: () => void
}

/** The cinema: the sign with what's next and its cover, in a dark room that takes the colours of the picture. */
export function Sign({ p, onWatched, onShow }: Props) {
  const { next, finished } = p
  const cover = next?.lesson ?? (finished ?? englishList.groups[0]).lessons[0]
  return (
    <div className="room">
      {/* the light of the picture falls on the walls and the seats */}
      <div className="light" aria-hidden="true">
        <Cover key={cover.id} id={cover.id} big />
      </div>
      <i className="curtain" aria-hidden="true" />
      <i className="curtain right" aria-hidden="true" />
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
      <div className="seats" aria-hidden="true">
        <i />
        <i />
        <i />
        <div className="spill">
          <Cover key={cover.id} id={cover.id} big />
        </div>
      </div>
    </div>
  )
}
