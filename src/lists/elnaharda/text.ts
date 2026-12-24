// The Arabic words that change: numbers, dates and lengths.

const DIGITS = '٠١٢٣٤٥٦٧٨٩'
export const ar = (text: number | string) => String(text).replace(/\d/g, (d) => DIGITS[Number(d)])

const everyday = new Intl.DateTimeFormat('ar-EG-u-ca-gregory-nu-arab', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})
/** "الخميس، ٢٤ ديسمبر" for a date written as YYYY-MM-DD. */
export const dateText = (iso: string) => everyday.format(new Date(`${iso}T12:00:00Z`))

export const minutesOf = (seconds: number) => Math.round(seconds / 60)

/** "١٢ دقيقة", and "١٠ دقايق": from three to ten the word is a plural. */
export function minutesText(seconds: number) {
  const n = minutesOf(seconds)
  return `${ar(n)} ${n >= 3 && n <= 10 ? 'دقايق' : 'دقيقة'}`
}

/** "١٢ دقيقة", or "١٢ و١٩ دقيقة" for a day with two videos. It stays on one line, away from the date before it. */
export const lengthsText = (videos: readonly { seconds: number }[]) =>
  videos
    .map((v, i) => (i < videos.length - 1 ? ar(minutesOf(v.seconds)) : minutesText(v.seconds)))
    .join(' و')
    .replace(/ /g, '\u00a0')

/** What to call the videos of a day that has two */
export const WHICH = ['الأولى', 'التانية']

const NEAR: Record<string, string> = { '-1': 'امبارح', '0': 'النهاردة', '1': 'بكرة' }
/** Yesterday, today or tomorrow, counted in days from today. */
export const nearText = (days: number): string | null => NEAR[days] ?? null

export const NO_NAMES = 'الفيديو ده مش مكتوب تحته أسماء'
