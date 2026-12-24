import { useRef, useState, type FormEvent } from 'react'
import { downloadText, readTicksFile, replaceQuestion, savedMessage } from '../../../shared/ticksFile'
import { isOptional, itemLabel, type Item, type OnePaceList } from '../model'
import { STORAGE_KEY, SWITCH_NAMES, ticksFileOf, type OnePaceState } from '../state'
import { upToArcLabel } from '../text'
import { useSync } from '../../../sync/context'

interface Props {
  list: OnePaceList
  state: OnePaceState
  setState: (next: OnePaceState | ((prev: OnePaceState) => OnePaceState), options?: { fromFile: boolean }) => void
  /** where "I've watched up to" starts: the item in the link, or the next one */
  startItem: Item | null
}

const SWITCHES = [
  ['showTitles', 'Show all titles'],
  ['showFilms', 'Show movies and specials'],
  ['showFiller', 'Show filler'],
] as const

/** The switches, "I've watched up to", and saving or loading ticks. */
export function Controls({ list, state, setState, startItem }: Props) {
  const { clearNote } = useSync()
  const mainArcs = list.arcs.filter((a) => !isOptional(a))
  const [upArc, setUpArc] = useState(() => startItem?.arc.slug ?? mainArcs[0].slug)
  const [upItem, setUpItem] = useState(() => startItem?.id ?? mainArcs[0].items[0].id)
  const [message, setMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const arcItems = mainArcs.find((a) => a.slug === upArc)!.items

  const chooseArc = (slug: string) => {
    setUpArc(slug)
    setUpItem(mainArcs.find((a) => a.slug === slug)!.items[0].id)
  }

  const tickUpTo = (e: FormEvent) => {
    e.preventDefault()
    const it = list.byId[upItem]
    if (!it || it.i === undefined) return
    setState((s) => {
      const w = new Set(s.watched)
      for (const x of list.items) if (x.i! <= it.i!) w.add(x.id)
      return { ...s, watched: w }
    })
  }

  const clearAll = () => {
    if (window.confirm("Clear every tick? This can't be undone." + clearNote(STORAGE_KEY)))
      setState((s) => ({ ...s, watched: new Set() }))
  }

  const save = () => {
    const f = ticksFileOf(state)
    downloadText(f.name, f.text)
    setMessage(savedMessage(f.count, f.name))
  }

  const load = async (file: File | undefined) => {
    if (!file) return
    const r = readTicksFile(file.name, await file.text(), (id) => Object.hasOwn(list.byId, id), SWITCH_NAMES)
    if (!r.ok) return setMessage(r.message)
    if (state.watched.size && !window.confirm(replaceQuestion(state.watched.size, r.ids.length))) {
      return setMessage('Nothing changed.')
    }
    setState((s) => ({ ...s, ...r.switches, watched: new Set(r.ids) }), { fromFile: true })
    setMessage(r.message)
  }

  return (
    <>
      <div className="controls">
        {SWITCHES.map(([key, text]) => (
          <button
            key={key}
            type="button"
            className="toggle"
            aria-pressed={state[key]}
            onClick={() => setState((s) => ({ ...s, [key]: !s[key] }))}
          >
            {text}
          </button>
        ))}
        <form className="upto" onSubmit={tickUpTo}>
          <label htmlFor="upto-arc">I've watched up to</label>
          <select id="upto-arc" value={upArc} onChange={(e) => chooseArc(e.target.value)}>
            {mainArcs.map((a) => (
              <option key={a.slug} value={a.slug}>
                {upToArcLabel(a)}
              </option>
            ))}
          </select>
          <select
            id="upto-item"
            aria-label="Part or episode"
            value={upItem}
            onChange={(e) => setUpItem(e.target.value)}
          >
            {arcItems.map((it) => (
              <option key={it.id} value={it.id}>
                {itemLabel(it)}
              </option>
            ))}
          </select>
          <button className="btn" type="submit">
            Tick all up to there
          </button>
        </form>
        <div className="tick-files">
          <button className="linkish" type="button" onClick={save}>
            Save my ticks to a file
          </button>
          <button className="linkish" type="button" onClick={() => fileInput.current?.click()}>
            Load ticks from a file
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
          <button className="linkish" type="button" onClick={clearAll}>
            Clear all ticks
          </button>
        </div>
      </div>
      <p className="ticks-msg" role="status">
        {message}
      </p>
    </>
  )
}
