import { useCallback, useEffect, useState } from 'react'
import type { Stories } from './stories'
import { useAgain } from './useAgain'
import { isOffline } from './useStories'

interface Got {
  from: Stories
  id: string
  /** null: it didn't come */
  address: string | null
  /** It didn't come because there was no internet */
  lost: boolean
}

/** The address of a picture in my account: undefined while it's coming, null when it doesn't. */
export function usePicture(stories: Stories | null, id: string | undefined) {
  const [got, setGot] = useState<Got | null>(null)
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (!stories || !id) return
    let on = true
    const say = (address: string | null, lost: boolean) => on && setGot({ from: stories, id, address, lost })
    stories.picture(id).then(
      (address) => say(address, false),
      (e: unknown) => say(null, isOffline(e)),
    )
    return () => {
      on = false
    }
  }, [stories, id, turn])
  const now = got && got.from === stories && got.id === id ? got : null
  useAgain(
    !!now?.lost,
    useCallback(() => setTurn((n) => n + 1), []),
  )
  return now?.address === undefined ? undefined : now.address
}
