import { useRef, useState } from 'react'
import { plural } from '../../../shared/format'
import { downloadText } from '../../../shared/ticksFile'
import type { LogState } from '../model'
import { emptyState, makeLogFile, readLogFile, replaceLogQuestion } from '../state'
import { ALSO_IN_ACCOUNT, useSync } from '../../../sync/context'

interface Props {
  state: LogState
  setState: (next: LogState) => void
}

/** Save your log to a file, load it back (here or in another browser), or clear it. */
export function LogFooter({ state, setState }: Props) {
  const { signedIn } = useSync()
  const [message, setMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const have = state.entries.length

  const save = () => {
    const f = makeLogFile(state)
    downloadText(f.name, f.text)
    setMessage(f.message)
  }

  const load = async (file: File | undefined) => {
    if (!file) return
    const r = readLogFile(file.name, await file.text())
    if (!r.ok) return setMessage(r.message)
    if (have && !window.confirm(replaceLogQuestion(have, r.state.entries.length))) return setMessage('Nothing changed.')
    setState(r.state)
    setMessage(r.message)
  }

  const clear = () => {
    if (!have) return setMessage('Your log is already empty.')
    if (
      window.confirm(
        `Clear your whole log? This removes ${plural(have, 'thing')} and every tick.` +
          (signedIn ? ALSO_IN_ACCOUNT : ''),
      )
    ) {
      setState(emptyState)
      setMessage('Your log is empty now.')
    }
  }

  return (
    <footer className="log-footer">
      <div className="actions">
        <button type="button" className="btn" onClick={save}>
          Save my log to a file
        </button>
        <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
          Load my log from a file
        </button>
        <button type="button" className="link" onClick={clear}>
          Clear my log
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
        Made by Peter Mina in December 2026. Your log is saved in this browser. Not connected to RealLife English,
        Netflix or any studio.
      </p>
    </footer>
  )
}
