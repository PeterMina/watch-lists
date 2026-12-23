import { TAG_NAMES, type TagId } from '../model'
import { tagPressed, type ConanSettings } from '../progress'

type ButtonId = TagId | 'no-movies'

interface Group {
  label: string
  kinds?: boolean
  buttons: ButtonId[]
}

/** Two rows of button groups, like the old page */
const ROWS: Group[][] = [
  [
    { label: 'Main story, small moments and fan favorites', buttons: ['main', 'small', 'fav'] },
    { label: 'Side stories', buttons: ['kid', 'heiji', 'sato'] },
  ],
  [
    { label: 'More episodes', buttons: ['bonus', 'police'] },
    { label: 'Movies and extras', kinds: true, buttons: ['no-movies', 'movies', 'ovas', 'specials', 'spinoffs'] },
  ],
]

const TITLES: Partial<Record<TagId, string>> = {
  ovas: 'OVAs, also the educational, web and short-story ones',
  specials: 'TV and planetarium specials, recaps and crossovers',
  spinoffs: "Magic Kaito, Zero's Tea Time, The Culprit Hanzawa and live action",
}

interface Props {
  settings: ConanSettings
  onTag: (t: TagId) => void
  onNoMovies: () => void
  onAllOn: () => void
}

/** The tag buttons. A case shows if any of its tags is on. */
export function TagControls({ settings, onTag, onNoMovies, onAllOn }: Props) {
  return (
    <div className="controls">
      <div className="wrap">
        {ROWS.map((groups, r) => (
          <div key={r} className="segrow">
            {groups.map((g) => (
              <div key={g.label} className={g.kinds ? 'seg kinds' : 'seg'} role="group" aria-label={g.label}>
                {g.buttons.map((b) =>
                  b === 'no-movies' ? (
                    <button
                      key={b}
                      type="button"
                      data-movies="none"
                      aria-pressed={settings.movies === 'none'}
                      onClick={onNoMovies}
                    >
                      No movies
                    </button>
                  ) : (
                    <button
                      key={b}
                      type="button"
                      data-tag={b}
                      title={TITLES[b]}
                      aria-pressed={tagPressed(settings, b)}
                      onClick={() => onTag(b)}
                    >
                      {TAG_NAMES[b]}
                    </button>
                  ),
                )}
              </div>
            ))}
          </div>
        ))}
        <p className="tags-hint">
          Tap a button to turn it off or on. A case can have more than one tag, and it shows if any of them is on.{' '}
          <button type="button" className="linkbtn" id="all-tags" onClick={onAllOn}>
            Turn all on
          </button>
        </p>
      </div>
    </div>
  )
}
