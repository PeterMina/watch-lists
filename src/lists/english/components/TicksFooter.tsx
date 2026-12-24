import { useRef, useState } from 'react'
import { longDay } from '../../../shared/format'
import { downloadText, readTicksFile, replaceQuestion, savedMessage } from '../../../shared/ticksFile'
import { useSync } from '../../../sync/context'
import type { EnglishState } from '../model'
import { emptyState, englishList, readFileSettings, STORAGE_KEY, ticksFileOf } from '../state'

interface Props {
  state: EnglishState
  setState: (next: EnglishState, options?: { fromFile: boolean }) => void
}

/** Save your ticks to a file, load them back (here or in another browser), or clear them. */
export function TicksFooter({ state, setState }: Props) {
  const { clearNote } = useSync()
  const [message, setMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const save = () => {
    const f = ticksFileOf(state)
    downloadText(f.name, f.text)
    setMessage(savedMessage(f.count, f.name))
  }

  const load = async (file: File | undefined) => {
    if (!file) return
    const isKnown = (id: string) => Object.hasOwn(englishList.byId, id)
    const r = readTicksFile(file.name, await file.text(), isKnown, (data) => readFileSettings(data))
    if (!r.ok) return setMessage(r.message)
    if (state.watched.size && !window.confirm(replaceQuestion(state.watched.size, r.ids.length))) {
      return setMessage('Nothing changed.')
    }
    setState({ watched: new Set(r.ids), last: r.switches.last }, { fromFile: true })
    setMessage(r.message)
  }

  const clear = () => {
    if (window.confirm('Clear all your ticks on this page?' + clearNote(STORAGE_KEY))) setState(emptyState)
  }

  return (
    <footer className="log-footer">
      <div className="actions">
        <button type="button" className="btn" onClick={save}>
          Save my ticks to a file
        </button>
        <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
          Load ticks from a file
        </button>
        <button type="button" className="link" onClick={clear}>
          Clear my ticks
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          data-testid="load-file"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            void load(f)
          }}
        />
      </div>
      <p className="ticks-msg" role="status">
        {message}
      </p>
      <p className="made">
        The lessons are RealLife English's own videos, from their YouTube channel Learn English With TV Series, as of{' '}
        {longDay(englishList.checked)}. Shorts, and videos that aren't about one movie or series, are left out.
      </p>
      <p className="made">
        Made by Peter Mina in December 2026. Not connected to RealLife English, YouTube or any studio.
      </p>
    </footer>
  )
}
