import { useCallback, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'

/**
 * Which chapters of a long list are open. The one in the link (#arc-3) starts open, or else the one I'm in.
 * `ids` are the chapters' ids, `current` is the one I'm in (null when everything is done).
 */
export function useFolds(ids: readonly string[], current: string | null) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => {
    const linked = window.location.hash.slice(1)
    const first = ids.includes(linked) ? linked : current
    return new Set(first ? [first] : [])
  })

  // The next chapter opens when one is finished. What is above me never changes by itself, because the page
  // would jump under my finger: the finished chapter stays open, and an earlier one stays closed.
  const [was, setWas] = useState(current)
  if (current !== was) {
    setWas(current)
    if (current && ids.indexOf(current) > ids.indexOf(was ?? '')) setOpen(new Set([...open, current]))
  }

  const onOpen = useCallback((id: string, isOpen: boolean) => {
    setOpen((o) => {
      if (o.has(id) === isOpen) return o
      const copy = new Set(o)
      if (isOpen) copy.add(id)
      else copy.delete(id)
      return copy
    })
  }, [])

  /** For the whole page: a link to a chapter opens it first, then the browser goes there. */
  const onLink = (e: MouseEvent) => {
    const id = (e.target as Element).closest('a')?.getAttribute('href')?.replace(/^#/, '')
    if (id && ids.includes(id)) flushSync(() => onOpen(id, true))
  }

  return { open, onOpen, onLink }
}
