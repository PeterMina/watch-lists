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

  /** My last tap was inside a chapter, so I'm in the middle of the list */
  const [inList, setInList] = useState(false)

  // The chapter I'm in changed.
  const [was, setWas] = useState(current)
  if (current !== was) {
    setWas(current)
    const next = new Set(open)
    if (inList) {
      // By my own tick: what is above me never changes, because the page would jump under my finger. The
      // finished chapter stays open and the next one opens; an earlier one stays closed.
      if (current && ids.indexOf(current) > ids.indexOf(was ?? '')) next.add(current)
    } else {
      // By ticks from my account or a file, a switch or a tag: the new one opens instead of the old one.
      if (was) next.delete(was)
      if (current) next.add(current)
    }
    setOpen(next)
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

  /** For the whole page. A link to a chapter opens it first, then the browser goes there. */
  const onClick = (e: MouseEvent) => {
    const el = e.target as Element
    setInList(el.closest('.fold-body') !== null)
    const id = el.closest('a')?.getAttribute('href')?.replace(/^#/, '')
    if (id && ids.includes(id)) flushSync(() => onOpen(id, true))
  }

  return { open, onOpen, onClick }
}
