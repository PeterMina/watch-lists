// The words on the Deepstash Log page.

import { plural } from '../../shared/format'
import { MOST_ADDED, type Added } from './model'

/** Under the title: how many you finished, and how many are waiting. */
export function shelfText(finished: number, reading: number, waiting: number): string {
  if (!finished && !reading) return `${plural(waiting, 'book')} are on the shelf. Take one down to start.`
  const left = waiting ? `${waiting} more ${waiting === 1 ? 'is' : 'are'} waiting on the shelf.` : 'The shelf is empty.'
  return finished ? `You finished ${plural(finished, 'book')}. ${left}` : left
}

/** Under "Reading something else?", after you added a book. */
export function addedText(result: Added, typed: string): string {
  const name = `“${typed.trim()}”`
  if (result.ok) return `${name} is on your shelf.`
  if (result.reason === 'have') return `${name} is already here.`
  if (result.reason === 'full') return `Your shelf is full: it holds ${MOST_ADDED} books of your own.`
  return 'Type a name first.'
}
