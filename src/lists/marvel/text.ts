// The words on each row of the Marvel list.

import { formatMinutes, longDay, plural } from '../../shared/format'
import type { GroupId, Title } from './model'

/** Who made it, for titles from outside Marvel Studios */
export const MADE_BY: Partial<Record<GroupId, string>> = {
  'marvel-tv': 'Marvel Television',
  netflix: 'Netflix',
  'fox-xmen': '20th Century Fox',
  'sony-spider-man': 'Sony Pictures',
  'sony-ssu': 'Sony Pictures',
  'spider-verse': 'Sony Pictures Animation',
}

export function kindWord(t: Title): string {
  if (t.kind === 'movie') return t.group === 'spider-verse' ? 'Animated movie' : 'Movie'
  if (t.kind === 'season') return t.group === 'studios-animated' ? 'Animated show' : 'Show'
  if (t.kind === 'special') return 'Special'
  return 'Short film'
}

/** Non-breaking spaces, so "1 h 44 min" never breaks across two lines on a phone */
const keepTogether = (text: string) => text.replace(/ /g, '\u00a0')

/** "Movie, 2 May 2008, 2 h 6 min" or "Show, 6 episodes, from 5 October 2023, about 4 h 50 min" */
export function infoLine(t: Title): string {
  if (t.coming) return `${kindWord(t)}, comes out ${longDay(t.released)}`
  const parts = [kindWord(t)]
  if (t.kind === 'season') {
    if (t.episodes) parts.push(plural(t.episodes, 'episode'))
    parts.push(`from ${longDay(t.released)}`)
    if (t.minutes) parts.push(keepTogether(formatMinutes(t.minutes, true)))
  } else {
    parts.push(longDay(t.released))
    if (t.minutes) parts.push(keepTogether(formatMinutes(t.minutes)))
  }
  return parts.join(', ')
}

/** The tick button's name for screen readers */
export const tickLabel = (t: Title) => `${t.name} (${t.released.slice(0, 4)}), watched`
