/** "2 h 29 min", "45 min", "3 h". With approx, "about 2 h 29 min". */
export function formatMinutes(minutes: number, approx = false): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const text = h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`
  return approx ? `about ${text}` : text
}

/** ["a", "b", "c"] -> "a, b and c" */
export function joinAnd(words: string[]): string {
  if (words.length < 2) return words.join('')
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}

/** plural(1, "tick") -> "1 tick", plural(3, "tick") -> "3 ticks" */
export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

/** "19-21" -> "19–21" (an en dash between numbers) */
export function numberRange(text: string | undefined): string {
  return String(text ?? '').replace(/(\d)-(\d)/g, '$1–$2')
}

/** Today's date as YYYY-MM-DD, in local time. */
export function isoDay(date = new Date()): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${mm}-${dd}`
}

/** "2026-12-24" -> "Thursday 24 December" */
export const weekdayText = (day: string) =>
  new Date(`${day}T12:00`)
    .toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    .replace(',', '')

/** "2026-12-21" -> "21 December 2026", or "" if it isn't a date like that. */
export function longDay(iso: unknown): string {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''
  return new Date(`${iso}T12:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}
