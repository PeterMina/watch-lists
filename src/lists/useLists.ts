import { useSync } from '../sync/context'
import { LISTS } from './registry'

/** The lists to name on a page: all of them for me, and for anyone else without the ones only I can see. */
export function useLists() {
  const { isMe } = useSync()
  return LISTS.filter((l) => isMe || !l.onlyMe)
}
