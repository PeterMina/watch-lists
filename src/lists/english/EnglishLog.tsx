import { useCallback, useState } from 'react'
import { plural } from '../../shared/format'
import { ListsNav } from '../../shared/ListsNav'
import { useStoredState } from '../../shared/storage'
import { usePageSetup } from '../../shared/usePageSetup'
import { EntryCard } from './components/EntryCard'
import { EntryForm } from './components/EntryForm'
import { LogFooter } from './components/LogFooter'
import {
  changeEntry,
  emptyForm,
  entryProgress,
  logProgress,
  makeId,
  newEntry,
  setTick,
  type Entry,
  type FormResult,
  type Kind,
  type LogState,
} from './model'
import { parseState, serializeState, STORAGE_KEY } from './state'
import { doneText, groupsText, metaLine, nextLine } from './text'
import './english.css'

type Checked = Extract<FormResult, { ok: true }>

/** Smooth scrolling, unless the reader asked their system for less motion. */
const motion = (): ScrollBehavior =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'

/** Scrolls to an episode's tick box and puts the keyboard there. */
function showInList(entryId: string, k: string) {
  const el = document.getElementById(`entry-${entryId}`)?.querySelector<HTMLElement>(`[data-key="${k}"]`)
  el?.scrollIntoView?.({ block: 'center', behavior: motion() })
  el?.focus({ preventScroll: true })
}

/** English Log: the movies, series and RealLife lessons you watch to learn English. You fill it yourself. */
export default function EnglishLog() {
  usePageSetup('English Log: the movies, series and lessons I watch to learn English', '#e4e6e9')
  const [state, setState] = useStoredState<LogState>(STORAGE_KEY, parseState, serializeState)
  const [adding, setAdding] = useState(false)
  const p = logProgress(state)
  const empty = !state.entries.length
  const boxOpen = adding || empty

  const tick = useCallback(
    (id: string, k: string, on: boolean) => setState((s) => setTick(s, id, k, on, Date.now())),
    [setState],
  )
  const change = useCallback(
    (id: string, r: Checked) =>
      setState((s) => ({ entries: s.entries.map((e) => (e.id === id ? changeEntry(e, r) : e)) })),
    [setState],
  )
  const remove = useCallback(
    (e: Entry) => {
      const ticks = e.watched.length ? ` Its ${plural(e.watched.length, 'tick')} will go too.` : ''
      if (window.confirm(`Remove ${e.name} from your log?${ticks}`))
        setState((s) => ({ entries: s.entries.filter((x) => x.id !== e.id) }))
    },
    [setState],
  )
  const add = (kind: Kind, r: Checked) => {
    const id = makeId()
    setState((s) => ({ entries: [...s.entries, newEntry(kind, r, s, id, Date.now())] }))
    setAdding(false)
    // the new card is drawn on the next frame: show it
    requestAnimationFrame(() =>
      document.getElementById(`entry-${id}`)?.scrollIntoView?.({ block: 'start', behavior: motion() }),
    )
  }

  const rows = state.entries.map((entry) => ({ entry, finished: entryProgress(entry).finished }))
  const watching = rows.filter((r) => !r.finished)
  const finished = rows.filter((r) => r.finished)
  const card = (entry: (typeof rows)[number]['entry']) => (
    <EntryCard key={entry.id} entry={entry} onTick={tick} onChange={change} onRemove={remove} />
  )

  return (
    <div className="english-page">
      <div className="sheet-stack">
        <div className="sheet">
          <span className="hole h1 brad" aria-hidden="true" />
          <span className="hole h2" aria-hidden="true" />
          <span className="hole h3 brad" aria-hidden="true" />

          <ListsNav current="english-log" />

          <header className="title-page">
            <h1>English Log</h1>
            <p className="by">
              The movies, series and RealLife lessons
              <br />I watch to learn English.
            </p>
            <p className="small">Add what you watch, tick each episode, and the page keeps your place.</p>
          </header>

          <section className="next-up" aria-labelledby="next-up-title">
            <p className="slug" id="next-up-title">
              Next up
            </p>
            {p.next ? (
              <>
                <h2>{p.next.entry.name}</h2>
                <p>{p.next.entry.kind === 'movie' ? metaLine(p.next.entry) : nextLine(p.next.entry, p.next.key)}</p>
                <div className="actions">
                  <button type="button" className="btn red" onClick={() => tick(p.next!.entry.id, p.next!.key, true)}>
                    Watched it
                  </button>
                  <button type="button" className="link" onClick={() => showInList(p.next!.entry.id, p.next!.key)}>
                    Show in list
                  </button>
                </div>
              </>
            ) : empty ? (
              <>
                <h2>Nothing yet</h2>
                <p>Add a movie, a series or RealLife lessons below to start.</p>
              </>
            ) : (
              <>
                <h2>All done</h2>
                <p>You've watched everything in your log. Add something new below.</p>
              </>
            )}
          </section>
          {!empty && (
            <p className="progress" id="progress">
              <b>{doneText(p)}</b> {groupsText(p)}
            </p>
          )}

          {boxOpen ? (
            <section className="add" aria-labelledby="add-title">
              <h2 id="add-title">Add to my log</h2>
              <EntryForm
                key={state.entries.length}
                mode="add"
                initial={emptyForm}
                onDone={add}
                onCancel={empty ? undefined : () => setAdding(false)}
              />
            </section>
          ) : (
            <p className="add-open">
              <button type="button" className="btn" onClick={() => setAdding(true)}>
                Add to my log
              </button>
            </p>
          )}

          {watching.length > 0 && (
            <section aria-labelledby="watching-title">
              <h2 className="group" id="watching-title">
                Watching
              </h2>
              {watching.map((r) => card(r.entry))}
            </section>
          )}
          {finished.length > 0 && (
            <section aria-labelledby="finished-title">
              <h2 className="group" id="finished-title">
                Finished
              </h2>
              {finished.map((r) => card(r.entry))}
            </section>
          )}

          <LogFooter state={state} setState={(next) => setState(next)} />
        </div>
      </div>
    </div>
  )
}
