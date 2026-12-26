import { describe, expect, it } from 'vitest'
import { bookOf } from '../model'
import { bookText, countText, CHAPTERS, episodeName, placeText, seenText } from '../text'

const at = (n: number, i: number) => bookOf(n).episodes[i]

describe('how many, in Arabic', () => {
  it.each([
    [1, 'أصحاح واحد'],
    [2, 'أصحاحين'],
    [3, '٣ أصحاحات'],
    [10, '١٠ أصحاحات'],
    [11, '١١ أصحاح'],
    [66, '٦٦ أصحاح'],
    [103, '١٠٣ أصحاحات'],
    [151, '١٥١ أصحاح'],
  ])('%i', (n, text) => expect(countText(n, CHAPTERS)).toBe(text))
})

describe('the name of an episode', () => {
  it('is its chapter, or its psalm', () => {
    expect(episodeName(bookOf(50), at(50, 3))).toBe('الأصحاح ٤')
    expect(episodeName(bookOf(21), at(21, 22))).toBe('المزمور ٢٣')
  })

  it('is "introduction" for the one before chapter 1', () => {
    expect(episodeName(bookOf(51), at(51, 0))).toBe('المقدمة')
    expect(episodeName(bookOf(51), at(51, 1))).toBe('الأصحاح ١')
  })

  it('says every chapter of a video about more than one', () => {
    expect(episodeName(bookOf(20), at(20, 3))).toBe('الأصحاحين ٤ و٥')
    expect(episodeName(bookOf(20), at(20, 14))).toBe('الأصحاحات ٢٥–٢٨')
  })

  it('comes after the book, in full', () => {
    expect(placeText(bookOf(50), at(50, 3))).toBe('إنجيل يوحنا، الأصحاح ٤')
    expect(placeText(bookOf(53), at(53, 1))).toBe('كورنثوس الأولى، الأصحاح ٢')
  })
})

describe('what a book has', () => {
  it('a video for every chapter', () => {
    expect(bookText(bookOf(50))).toBe('٢١ أصحاح، فيديو لكل أصحاح')
    expect(bookText(bookOf(21))).toBe('١٥١ مزمور، فيديو لكل مزمور')
  })

  it('a video for a few chapters together', () => {
    expect(bookText(bookOf(20))).toBe('٤٢ أصحاح في ٢٦ حلقة')
  })

  it('one chapter only', () => {
    expect(bookText(bookOf(64))).toBe('أصحاح واحد')
  })
})

describe('how far I am', () => {
  it('counts what I saw, and the books I finished', () => {
    expect(seenText(0, 900, 0)).toBe('شفت ٠ من ٩٠٠ حلقة')
    expect(seenText(30, 900, 1)).toBe('شفت ٣٠ من ٩٠٠ حلقة، وخلّصت سفر واحد')
    expect(seenText(99, 900, 4)).toBe('شفت ٩٩ من ٩٠٠ حلقة، وخلّصت ٤ أسفار')
  })
})
