import { describe, expect, it } from 'vitest'
import { ar, dateText, lengthsText, minutesText, nearText } from '../text'

describe('the words on the page', () => {
  it('writes numbers the Arabic way', () => {
    expect(ar(1743)).toBe('١٧٤٣')
    expect(ar('10 من 30')).toBe('١٠ من ٣٠')
  })

  it('says minutes the way people do', () => {
    expect(minutesText(738)).toBe('١٢ دقيقة')
    expect(minutesText(600)).toBe('١٠ دقايق')
    expect(minutesText(629)).toBe('١٠ دقايق')
    expect(minutesText(631)).toBe('١١ دقيقة')
  })

  it('gives the length of one video, or of both', () => {
    const lengths = (...seconds: number[]) => lengthsText(seconds.map((s) => ({ seconds: s })))
    expect(lengths(738)).toBe('١٢\u00a0دقيقة')
    expect(lengths(738, 1135)).toBe('١٢\u00a0و١٩\u00a0دقيقة')
    expect(lengths(1540, 579)).toBe('٢٦\u00a0و١٠\u00a0دقايق')
  })

  it('writes an everyday date, whatever the time zone', () => {
    expect(dateText('2026-12-24')).toBe('الخميس، ٢٤ ديسمبر')
    expect(dateText('2027-01-07')).toBe('الخميس، ٧ يناير')
  })

  it('names the days next to today', () => {
    expect(nearText(-1)).toBe('امبارح')
    expect(nearText(0)).toBe('النهاردة')
    expect(nearText(1)).toBe('بكرة')
    expect(nearText(2)).toBeNull()
    expect(nearText(-30)).toBeNull()
  })
})
