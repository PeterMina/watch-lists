import { useEffect } from 'react'
import { useSync } from '../../sync/context'
import { followApp } from './app'

/** Takes my workouts from the app while the site is open. Only for me. */
export function FollowApp() {
  const { isMe } = useSync()
  useEffect(() => (isMe ? followApp() : undefined), [isMe])
  return null
}
