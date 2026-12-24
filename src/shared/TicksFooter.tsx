import { useRef, useState, type ReactNode } from 'react'
import { useSync } from '../sync/context'
import type { ListKey } from '../sync/lists'
import { downloadText, replaceQuestion, savedMessage } from './ticksFile'
import './ticks-footer.css'

interface Props<S> {
  listKey: ListKey
  /** What this list keeps: ticks, or books */
  word?: 'tick' | 'book'
  /** How many you have now */
  count: number
  loadLabel?: string
  makeFile: () => { name: string; text: string; count: number }
  /** `keeps`: your ticks stay as they are, so there's no question to ask. */
  readFile: (
    name: string,
    text: string,
  ) => { ok: false; message: string } | { ok: true; message: string; count: number; state: S; keeps?: boolean }
  onLoad: (state: S) => void
  clearLabel?: string
  clearQuestion?: string
  onClear: () => void
  /** Where the list comes from, and who made the page */
  children: ReactNode
}

/** Save what you ticked to a file, load it back (here or in another browser), or clear it. */
export function TicksFooter<S>({
  listKey,
  word = 'tick',
  count,
  loadLabel = `Load ${word}s from a file`,
  makeFile,
  readFile,
  onLoad,
  clearLabel = 'Clear my ticks',
  clearQuestion = 'Clear all your ticks on this page?',
  onClear,
  children,
}: Props<S>) {
  const { clearNote } = useSync()
  const [message, setMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const save = () => {
    const f = makeFile()
    downloadText(f.name, f.text)
    setMessage(savedMessage(f.count, f.name, word))
  }

  const load = async (file: File | undefined) => {
    if (!file) return
    const r = readFile(file.name, await file.text())
    if (r.ok) {
      if (count && !r.keeps && !window.confirm(replaceQuestion(count, r.count, word)))
        return setMessage('Nothing changed.')
      onLoad(r.state)
    }
    setMessage(r.message)
  }

  const clear = () => {
    if (window.confirm(clearQuestion + clearNote(listKey))) onClear()
  }

  return (
    <>
      <div className="ticks-actions">
        <button type="button" onClick={save}>
          Save my {word}s to a file
        </button>
        <button type="button" onClick={() => fileInput.current?.click()}>
          {loadLabel}
        </button>
        <button type="button" onClick={clear}>
          {clearLabel}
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
      {children}
    </>
  )
}
