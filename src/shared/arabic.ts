// Numbers in Arabic, and the words that change with them.

const DIGITS = '٠١٢٣٤٥٦٧٨٩'
export const ar = (text: number | string) => String(text).replace(/\d/g, (d) => DIGITS[Number(d)])

export const minutesOf = (seconds: number) => Math.round(seconds / 60)

/** "١٢ دقيقة", and "١٠ دقايق": from three to ten the word is a plural. */
export function minutesText(seconds: number) {
  const n = minutesOf(seconds)
  return `${ar(n)} ${n >= 3 && n <= 10 ? 'دقايق' : 'دقيقة'}`
}
