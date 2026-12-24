import { useRef, useState } from 'react'
import { downloadText, readTicksFile, replaceQuestion, savedMessage } from '../../../shared/ticksFile'
import type { MarvelList } from '../model'
import type { MarvelState } from '../progress'
import { readFileSettings, STORAGE_KEY, ticksFileOf } from '../state'
import { useSync } from '../../../sync/context'

interface Props {
  list: MarvelList
  state: MarvelState
  setState: (update: (s: MarvelState) => MarvelState, options?: { fromFile: boolean }) => void
}

/** Save your ticks to a file, load them back (here or in another browser), or clear them. */
export function TicksFooter({ list, state, setState }: Props) {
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
    const r = readTicksFile(file.name, await file.text(), (id) => Object.hasOwn(list.byId, id), readFileSettings)
    if (!r.ok) return setMessage(r.message)
    if (state.watched.size && !window.confirm(replaceQuestion(state.watched.size, r.ids.length))) {
      return setMessage('Nothing changed.')
    }
    setState((s) => ({ ...s, ...r.switches, watched: new Set(r.ids) }), { fromFile: true })
    setMessage(r.message)
  }

  const clear = () => {
    if (window.confirm('Clear all your ticks on this page?' + clearNote(STORAGE_KEY)))
      setState((s) => ({ ...s, watched: new Set() }))
  }

  return (
    <footer>
      <div className="wrap">
        <p className="tickfile">
          <button type="button" onClick={save}>
            Save my ticks to a file
          </button>
          <button type="button" onClick={() => fileInput.current?.click()}>
            Load ticks from a file
          </button>
          <button type="button" onClick={clear}>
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
        </p>
        <p className="ticks-msg" role="status">
          {message}
        </p>
        <p className="made">
          Made by Peter Mina in December 2026. A personal guide, not connected to Marvel, Disney or any other studio.
          Photo by{' '}
          <a href="https://unsplash.com/photos/a-city-with-a-body-of-water-in-the-background-0FckORbGMhU">
            Nadja Uzelac
          </a>{' '}
          on Unsplash.
        </p>
      </div>
    </footer>
  )
}
