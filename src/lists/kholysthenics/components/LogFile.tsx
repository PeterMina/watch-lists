import { useRef, useState } from 'react'
import { isoDay } from '../../../shared/format'
import { downloadText, savedMessage } from '../../../shared/ticksFile'
import { readTraining, saveTraining } from '../state'
import { fileText, inLine, planLoad, readFile, type TrainingSession } from '../training'

/** Loads a log from a file. It says what would change, and waits for me. */
export function LoadFile({ label, className }: { label: string; className?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<TrainingSession[] | null>(null)
  const [message, setMessage] = useState('')
  const plan = file && planLoad(readTraining().sessions, file)

  const open = async (f: File | undefined) => {
    if (!f) return
    const read = readFile(await f.text())
    const nothing = read.ok ? planLoad(readTraining().sessions, read.sessions).message : read.problem
    setMessage(nothing ?? '')
    setFile(read.ok && !nothing ? read.sessions : null)
  }
  const load = () => {
    // what I have may have changed while the question was open
    const { sessions } = planLoad(readTraining().sessions, file!)
    setFile(null)
    if (sessions && !saveTraining(sessions)) return setMessage('This browser has no room to save it. Nothing changed.')
    const next = inLine(readTraining().sessions).find((s) => s.status === 'planned')
    setMessage(next ? `Loaded. Day ${next.day} ${next.type} is next.` : 'Loaded.')
  }

  return (
    <>
      <button type="button" className={className} onClick={() => input.current?.click()}>
        {label}
      </button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        data-testid="load-log"
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          void open(f)
        }}
      />
      <div className="answer" role="status">
        {plan?.question ? (
          <>
            <p>{plan.question}</p>
            <button type="button" onClick={load}>
              Load
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null)
                setMessage('Nothing changed.')
              }}
            >
              Not now
            </button>
          </>
        ) : (
          message && <p>{message}</p>
        )}
      </div>
    </>
  )
}

/** My log as a file: to plan the next block from, and to bring that block in. */
export function LogFile({ sessions, last }: { sessions: TrainingSession[]; last: number | undefined }) {
  const [saved, setSaved] = useState('')
  const save = () => {
    const name = `kholysthenics-${isoDay()}.json`
    downloadText(name, fileText(sessions))
    setSaved(savedMessage(sessions.length, name, 'session'))
  }
  return (
    <section className="wrap file" id="file" aria-labelledby="next-block">
      <h2 id="next-block">My next block</h2>
      <p className="lead">
        {last !== undefined && `After day ${last} I need new sessions. `}I save my log to a file, plan the next block
        from it, and load it here.
      </p>
      <div className="two">
        <button type="button" onClick={save}>
          Save my log to a file
        </button>
        <LoadFile label="Load my next block" />
      </div>
      <p role="status">{saved}</p>
    </section>
  )
}
