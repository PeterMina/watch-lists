import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { readForm, type EntryForm as Form, type FormField, type FormResult, type Kind } from '../model'

const KINDS: { kind: Kind; label: string }[] = [
  { kind: 'movie', label: 'Movie' },
  { kind: 'series', label: 'Series' },
  { kind: 'lessons', label: 'RealLife lessons' },
]

interface Props {
  /** Add a new entry, or change one (then the kind is fixed and there's no "already watched") */
  mode: 'add' | 'change'
  initial: Form
  onDone: (kind: Kind, result: Extract<FormResult, { ok: true }>) => void
  /** Left out when there's nothing to go back to (an empty log) */
  onCancel?: () => void
}

/** The Add box, and the Change box on a card. It says what to fix before anything is saved. */
export function EntryForm({ mode, initial, onDone, onCancel }: Props) {
  const [f, setF] = useState(initial)
  const [error, setError] = useState<{ field: FormField; message: string } | null>(null)
  const id = useId()
  const fields = useRef<Partial<Record<FormField, HTMLInputElement | null>>>({})
  const set = (change: Partial<Form>) => setF((old) => ({ ...old, ...change }))

  useEffect(() => {
    if (error) fields.current[error.field]?.focus()
  }, [error])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = readForm(mode === 'change' ? { ...f, upToSeason: '', upToEpisode: '', watchedMovie: false } : f)
    if (!r.ok) return setError({ field: r.field, message: r.message })
    setError(null)
    onDone(f.kind, r)
  }

  const errorFor = (field: FormField) =>
    error?.field === field ? (
      <p className="error" id={`${id}-${field}-error`}>
        {error.message}
      </p>
    ) : null
  const invalid = (field: FormField) =>
    error?.field === field ? { 'aria-invalid': true, 'aria-describedby': `${id}-${field}-error` } : {}

  return (
    <form className="entry-form" onSubmit={submit} noValidate>
      <div className="field">
        <span className="lab" id={`${id}-kind`}>
          What is it?
        </span>
        {mode === 'add' ? (
          <div className="kinds" role="group" aria-labelledby={`${id}-kind`}>
            {KINDS.map((k) => (
              <button
                key={k.kind}
                type="button"
                aria-pressed={f.kind === k.kind}
                onClick={() => {
                  set({ kind: k.kind })
                  setError(null)
                }}
              >
                {k.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="fixed">{KINDS.find((k) => k.kind === f.kind)!.label}</p>
        )}
      </div>

      <div className="field">
        <label htmlFor={`${id}-name`}>Name</label>
        <input
          id={`${id}-name`}
          ref={(el) => {
            fields.current.name = el
          }}
          value={f.name}
          maxLength={120}
          autoComplete="off"
          onChange={(e) => set({ name: e.target.value })}
          {...invalid('name')}
        />
        {errorFor('name')}
      </div>

      {f.kind !== 'movie' && (
        <div className="field">
          <label htmlFor={`${id}-counts`}>{f.kind === 'series' ? 'Episodes in each season' : 'How many lessons'}</label>
          <input
            id={`${id}-counts`}
            ref={(el) => {
              fields.current.counts = el
            }}
            className={f.kind === 'lessons' ? 'short' : undefined}
            value={f.counts}
            inputMode={f.kind === 'lessons' ? 'numeric' : 'text'}
            autoComplete="off"
            onChange={(e) => set({ counts: e.target.value })}
            {...invalid('counts')}
          />
          {errorFor('counts')}
          {f.kind === 'series' && <p className="hint">Type how many episodes each season has, with commas.</p>}
        </div>
      )}

      {f.kind !== 'lessons' && (
        <div className="field">
          <label htmlFor={`${id}-where`}>Where I watch it</label>
          <input
            id={`${id}-where`}
            value={f.where}
            maxLength={40}
            autoComplete="off"
            onChange={(e) => set({ where: e.target.value })}
          />
          <p className="hint">Like Netflix. You can leave this empty.</p>
        </div>
      )}

      {mode === 'add' && (
        <div className="field">
          <span className="lab">Already watched some?</span>
          {f.kind === 'movie' ? (
            <label className="check">
              <input
                type="checkbox"
                checked={f.watchedMovie}
                onChange={(e) => set({ watchedMovie: e.target.checked })}
              />
              I've watched it
            </label>
          ) : (
            <div className="upto">
              {f.kind === 'series' && (
                <>
                  <label htmlFor={`${id}-season`}>Up to season</label>
                  <input
                    id={`${id}-season`}
                    ref={(el) => {
                      fields.current.upTo = el
                    }}
                    className="short"
                    inputMode="numeric"
                    value={f.upToSeason}
                    onChange={(e) => set({ upToSeason: e.target.value })}
                    {...invalid('upTo')}
                  />
                </>
              )}
              <label htmlFor={`${id}-episode`}>{f.kind === 'series' ? 'episode' : 'Up to lesson'}</label>
              <input
                id={`${id}-episode`}
                ref={(el) => {
                  if (f.kind === 'lessons') fields.current.upTo = el
                }}
                className="short"
                inputMode="numeric"
                value={f.upToEpisode}
                onChange={(e) => set({ upToEpisode: e.target.value })}
                {...invalid('upTo')}
              />
            </div>
          )}
          {errorFor('upTo')}
          {f.kind !== 'movie' && (
            <p className="hint">Ticks everything up to there, so you don't tick them one by one.</p>
          )}
        </div>
      )}

      <div className="actions">
        <button type="submit" className="btn red">
          {mode === 'add' ? 'Add it' : 'Save changes'}
        </button>
        {onCancel && (
          <button type="button" className="link" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
