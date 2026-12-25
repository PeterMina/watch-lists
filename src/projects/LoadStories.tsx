import { useRef, useState, useSyncExternalStore } from 'react'
import { plural } from '../shared/format'
import { errorCode } from '../sync/cloud'
import { OPEN_PROJECTS } from './projects'
import type { Plan, Stories } from './stories'
import { readStoryFile, type StoryFile } from './storyFile'
import { isOffline, isRefused } from './useStories'

function question({ stories, send }: Plan, file: StoryFile) {
  const line = ({ id, before, after, same }: Plan['stories'][number], i: number) => {
    const name = file.stories[i].card?.name ?? OPEN_PROJECTS.find((p) => p.id === id)!.name
    if (!before) return `${name}: new, ${plural(after, 'episode')}`
    if (same) return `${name}: no change`
    const now = `${name}: ${plural(before, 'episode')} now`
    return after < before ? `${now}, only ${after} in this file. Is it an older file?` : `${now}, ${after} after`
  }
  const keep = 'Keep this page open until it says it is done.'
  const last = send ? `${plural(send, 'picture')} ${send === 1 ? 'goes' : 'go'} with it. ${keep}` : keep
  return ['Put this file in your account?', '', ...stories.map(line), '', last].join('\n')
}

/** At the bottom of the Projects page, only for me: puts the stories file in my account. */
export function LoadStories({ stories }: { stories: Stories }) {
  const input = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const sent = useSyncExternalStore(stories.subscribe, stories.sending)

  async function load(file: File | undefined) {
    if (!file) return
    setMessage('')
    const text = await file.text().catch(() => null)
    if (text === null) return setMessage("This file can't be read. Nothing changed.")
    const read = readStoryFile(text)
    if (!read.ok) return setMessage(read.message)
    let done = 0
    let total = 0
    try {
      const plan = await stories.plan(read.file)
      if (plan.missing)
        return setMessage(
          `${plural(plan.missing, 'picture')} ${plan.missing === 1 ? 'is' : 'are'} not in this file, and not in your account either. Nothing changed.`,
        )
      if (!plan.send && plan.stories.every((s) => s.same))
        return setMessage('Everything in this file is already in your account.')
      if (!window.confirm(question(plan, read.file))) return setMessage('Nothing changed.')
      total = plan.send
      await stories.add(read.file, (n) => {
        done = n
      })
      const episodes = plan.stories.reduce((n, s) => n + s.after, 0)
      const many = plan.stories.length > 1
      setMessage(
        `Done. ${plural(plan.stories.length, 'story').replace('storys', 'stories')} with ${plural(episodes, 'episode')} ${many ? 'are' : 'is'} in your account.`,
      )
    } catch (e) {
      const where = total ? `Stopped after ${done} of ${plural(total, 'picture')}` : 'Stopped'
      if (isRefused(e)) setMessage(`${where}: your account said no.`)
      else if (isOffline(e)) setMessage(`${where}: no internet. Load the same file again, and it goes on from there.`)
      else {
        const what = errorCode(e) || String(e)
        setMessage(
          `${where}: something went wrong (${what}). Load the same file again later, and it goes on from there.`,
        )
      }
    }
  }

  return (
    <div className="load-stories">
      <button type="button" disabled={!!sent} onClick={() => input.current?.click()}>
        Load stories from a file
      </button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        data-testid="load-stories"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          void load(file)
        }}
      />
      {sent && (
        <label className="sending">
          Sending to your account: {sent.done} of {plural(sent.total, 'picture')}. Keep this page open.
          <progress value={sent.done} max={sent.total || 1} />
        </label>
      )}
      <p role="status">{message}</p>
    </div>
  )
}
