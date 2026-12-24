// Draws the whole النهاردة page in a test browser and clicks through it, on 15 كيهك 1743.

import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeStored } from '../../../shared/storage'
import Elnaharda from '../Elnaharda'
import { MONTHS } from '../model'
import { STORAGE_KEY } from '../state'

const at = (when: string) => vi.setSystemTime(new Date(when))
beforeEach(() => {
  vi.useFakeTimers()
  at('2026-12-24T18:00:00')
})
afterEach(() => vi.useRealTimers())

function draw(...watched: string[]) {
  if (watched.length) localStorage.setItem(STORAGE_KEY, JSON.stringify({ watched }))
  return render(
    <MemoryRouter>
      <Elnaharda />
    </MemoryRouter>,
  )
}
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')?.watched
const door = () => within(document.querySelector<HTMLElement>('.curtain')!)
const book = () => within(document.querySelector<HTMLElement>('.book')!)
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

describe('the door', () => {
  it('opens on today: its date, its saints and its episode', () => {
    draw()
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٥ كيهك')
    expect(door().getByText('الخميس، ٢٤ ديسمبر، سنة ١٧٤٣ للشهداء')).toBeInTheDocument()
    expect(
      door()
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['نياحة القديس غريغوريوس الأرمني', 'نياحة القديس لوكاس العمودي', 'نياحة القديس حزقيال من أرمنت'])
  })

  it('has one button to watch, or two on a day with two videos, under one tick', () => {
    draw()
    const links = () =>
      door()
        .getAllByRole('link')
        .map((a) => [a.textContent, a.getAttribute('href'), a.getAttribute('target')])
    expect(links()).toEqual([
      ['الحلقة الأولى ١٢ دقيقة', 'https://www.youtube.com/watch?v=UBahuka7Q7o', '_blank'],
      ['الحلقة التانية ١٩ دقيقة', 'https://www.youtube.com/watch?v=MFFARApxBMM', '_blank'],
    ])
    expect(door().getAllByRole('checkbox')).toHaveLength(1)
    press('بكرة، ١٦ كيهك')
    expect(links()).toEqual([['شوف الحلقة ١٤ دقيقة', 'https://www.youtube.com/watch?v=hfnW-fzStRI', '_blank']])
  })

  it('stays past midnight on the second video too', () => {
    at('2026-12-24T23:50:00')
    draw()
    fireEvent.click(door().getByRole('link', { name: /الحلقة التانية/ }))
    act(() => void vi.advanceTimersByTime(20 * 60_000))
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٥ كيهك')
  })

  it('goes to yesterday and tomorrow, further, and back to today', () => {
    draw()
    press('امبارح، ١٤ كيهك')
    expect(door().getByText('امبارح، الأربعاء، ٢٣ ديسمبر، سنة ١٧٤٣ للشهداء')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'النهاردة، ١٥ كيهك' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'ارجع للنهاردة' })).not.toBeInTheDocument() // the button beside it goes there
    press('١٣ كيهك')
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٣ كيهك')
    press('ارجع للنهاردة')
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٥ كيهك')
    expect(door().getByRole('heading', { level: 2 })).toHaveFocus() // the button that was pressed is gone
    expect(screen.queryByRole('button', { name: 'ارجع للنهاردة' })).not.toBeInTheDocument()
    press('بكرة، ١٦ كيهك')
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٦ كيهك')
  })

  it('moves on by itself at midnight', () => {
    at('2026-12-24T23:59:50')
    draw()
    act(() => void vi.advanceTimersByTime(40_000))
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٦ كيهك')
    expect(screen.getByRole('button', { name: 'امبارح، ١٥ كيهك' })).toBeInTheDocument()
  })

  it('is on the right day as soon as you come back to the page', () => {
    draw()
    at('2026-12-26T08:00:00') // the phone slept, so the timer never ran
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٧ كيهك')
  })

  it('stays past midnight on the day you went to, so its tick lands on that day', () => {
    at('2026-12-24T23:50:00')
    draw()
    press('امبارح، ١٤ كيهك')
    act(() => void vi.advanceTimersByTime(20 * 60_000))
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٤ كيهك')
    expect(door().getByText('الأربعاء، ٢٣ ديسمبر، سنة ١٧٤٣ للشهداء')).toBeInTheDocument() // no longer yesterday
    fireEvent.click(door().getByRole('checkbox'))
    expect(stored()).toEqual(['4-14'])
  })

  it('stays past midnight on the episode you opened, then goes to today', () => {
    at('2026-12-24T23:50:00')
    draw()
    fireEvent.click(door().getByRole('link', { name: /الحلقة الأولى/ }))
    act(() => void vi.advanceTimersByTime(20 * 60_000))
    expect(door().getByText('امبارح، الخميس، ٢٤ ديسمبر، سنة ١٧٤٣ للشهداء')).toBeInTheDocument()
    fireEvent.click(door().getByRole('checkbox'))
    expect(stored()).toEqual(['4-15'])
    act(() => void vi.advanceTimersByTime(3 * 3_600_000))
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٦ كيهك')
  })

  it('follows today again once you step back to it', () => {
    at('2026-12-24T23:50:00')
    draw()
    press('امبارح، ١٤ كيهك')
    press('النهاردة، ١٥ كيهك')
    act(() => void vi.advanceTimersByTime(20 * 60_000))
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٦ كيهك')
  })

  it('is on today in the morning, when the page was left on another day', () => {
    draw()
    press('امبارح، ١٤ كيهك')
    at('2026-12-25T08:00:00')
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٦ كيهك')
  })

  it('opens the next month when a new one starts', () => {
    at('2027-01-08T23:59:50') // 30 كيهك
    draw()
    expect(book().getByRole('heading', { name: 'كيهك' })).toBeInTheDocument()
    act(() => void vi.advanceTimersByTime(40_000))
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١ طوبه')
    expect(book().getByRole('heading', { name: 'طوبه' })).toBeInTheDocument()
  })

  it('also offers Easter, on Easter', () => {
    at('2027-05-02T23:50:00')
    draw()
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('٢٤ برمودة')
    expect(door().getByRole('link', { name: 'وكمان عيد القيامة' })).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=pdIjN1bZPew',
    )
    fireEvent.click(door().getByRole('link', { name: 'وكمان عيد القيامة' }))
    act(() => void vi.advanceTimersByTime(20 * 60_000)) // it's still there after midnight
    fireEvent.click(door().getByRole('checkbox', { name: 'شفت حلقة عيد القيامة' }))
    expect(stored()).toEqual(['easter'])
  })

  it('offers Christmas on 7 January too, when it falls on 28 كيهك', () => {
    at('2028-01-07T09:00:00')
    draw()
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('٢٨ كيهك')
    fireEvent.click(door().getByRole('checkbox', { name: 'شفت حلقة عيد الميلاد المجيد' }))
    expect(stored()).toEqual(['4-29'])
  })

  it('says so when a video has no names under it', () => {
    at('2027-03-22T09:00:00')
    draw()
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('١٣ برمهات')
    expect(door().getByText('الفيديو ده مش مكتوب تحته أسماء')).toBeInTheDocument()
    expect(door().queryByRole('list')).not.toBeInTheDocument()
  })

  it('says that 6 النسيء has no episode', () => {
    at('2027-09-11T12:00:00')
    draw()
    expect(door().getByRole('heading', { level: 2 })).toHaveTextContent('٦ النسيء')
    expect(door().getByText(/مالوش حلقة/)).toBeInTheDocument()
    expect(door().queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'بكرة، ١ توت' })).toBeInTheDocument()
  })
})

describe('ticking', () => {
  it('puts a cross in the wood, counts it, and takes it out again', () => {
    draw()
    const tick = () => door().getByRole('checkbox', { name: 'شفتها، حلقة ١٥ كيهك' }) // the words you see are in it
    expect(tick()).not.toBeChecked()
    expect(document.querySelectorAll('.month .day.in')).toHaveLength(0)
    fireEvent.click(tick())
    expect(tick()).toBeChecked()
    expect(stored()).toEqual(['4-15'])
    expect(document.querySelectorAll('.m4 .day.in.today')).toHaveLength(1)
    expect(book().getByText('شفت ١ من ٣٠، و١ من ٣٦٥ في السنة كلها')).toBeInTheDocument()
    expect(book().getByRole('checkbox', { name: 'شفت حلقة ١٥ كيهك' })).toBeChecked()
    fireEvent.click(tick())
    expect(stored()).toEqual([])
  })

  it('works in the book too, for any day and for the days that move', () => {
    draw()
    press(/^بابه/)
    fireEvent.click(book().getByRole('checkbox', { name: 'شفت حلقة ٣ بابه' }))
    fireEvent.click(book().getByRole('checkbox', { name: 'شفت حلقة أحد الشعانين' }))
    expect(stored()).toEqual(['2-3', 'palm-sunday'])
    expect(document.querySelectorAll('.m2 .day.in')).toHaveLength(1)
  })

  it('has both videos in the book, with both lengths and one tick', () => {
    draw()
    const row = within(book().getByText('نياحة القديس لوكاس العمودي').closest('li')!)
    expect(row.getByText('النهاردة، ١٢ و١٩ دقيقة')).toBeInTheDocument()
    expect(row.getByRole('link', { name: 'شوف الحلقة الأولى، ١٥ كيهك' })).toHaveTextContent('الأولى')
    expect(row.getByRole('link', { name: 'شوف الحلقة التانية، ١٥ كيهك' })).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=MFFARApxBMM',
    )
    expect(row.getAllByRole('checkbox')).toHaveLength(1)
    expect(book().getAllByRole('link', { name: 'شوف حلقة ١٦ كيهك' })).toHaveLength(1)
  })

  it('shows ticks that come from the account', () => {
    draw()
    act(() => writeStored(STORAGE_KEY, { watched: ['4-15'] }, 'cloud'))
    expect(door().getByRole('checkbox')).toBeChecked()
  })
})

describe('the months', () => {
  it('all thirteen are there, and today is in one of them only', () => {
    draw('1-1', '1-2')
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(12)
    expect(screen.getByRole('button', { name: 'توت، شفت ٢ من ٣٠' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'النسيء، شفت ٠ من ٥' })).toBeInTheDocument()
    expect(screen.getByRole('button', { pressed: true })).toHaveAccessibleName('كيهك، شفت ٠ من ٣٠')
    expect(document.querySelectorAll('.month .day')).toHaveLength(365)
    expect(document.querySelectorAll('.month .day.today')).toHaveLength(1)
  })

  it('start at the top right, as Arabic reads', () => {
    draw('1-1')
    expect(document.querySelector('.m1 .day.in')).toHaveAttribute('transform', 'translate(96 0)')
    expect(document.querySelectorAll('.m1 .day')[5]).toHaveAttribute('transform', 'translate(96 24)')
  })

  it('open as a page of the book, with the place moved there', () => {
    draw()
    press(/^بابه/)
    const title = book().getByRole('heading', { name: 'بابه' })
    expect(title).toHaveFocus()
    const [first] = book().getAllByRole('listitem')
    expect(first).toHaveTextContent('استشهاد القديسة أنسطاسية')
    expect(first).toHaveTextContent('الأحد، ١١ أكتوبر')
    expect(book().getByRole('link', { name: 'شوف حلقة ١ بابه' })).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=10OuYaINW6Y',
    )
  })

  it('go to the page also when that month is already open', () => {
    draw()
    press(/^كيهك/)
    expect(book().getByRole('heading', { name: 'كيهك' })).toHaveFocus()
  })

  it('keep following today after its own month was pressed', () => {
    at('2027-01-08T23:59:50') // 30 كيهك
    draw()
    press(/^كيهك/)
    act(() => void vi.advanceTimersByTime(40_000))
    expect(book().getByRole('heading', { name: 'طوبه' })).toBeInTheDocument()
  })

  it('mark today and the feasts', () => {
    draw()
    const now = document.querySelectorAll('.days [aria-current="date"]')
    expect(now).toHaveLength(1)
    expect(now[0]).toHaveTextContent('النهاردة، ١٢ و١٩ دقيقة')
    expect(document.querySelector('.days .feast')).toHaveTextContent('عيد الميلاد المجيد')
    press(/^بابه/) // it has a 15th too
    expect(document.querySelectorAll('.days [aria-current="date"]')).toHaveLength(0)
  })

  it('keep the days that move in a list of their own, with dates', () => {
    draw()
    const list = within(book().getByRole('region', { name: 'أيام بتتحرك في السنة القبطية' }))
    const rows = list.getAllByRole('listitem').map((li) => li.textContent)
    expect(rows).toHaveLength(18)
    expect(rows[0]).toContain('بدء السنة الميلاديةالجمعة، ١ يناير')
    expect(rows[9]).toContain('الجمعة العظيمةالجمعة، ٣٠ أبريل')
    expect(rows[11]).toContain('عيد القيامةالأحد، ٢ مايو')
  })
})

describe('for screen readers', () => {
  it('is Arabic, with the menu and the footer in English', () => {
    draw()
    const page = document.querySelector('.elnaharda-page')!
    expect([page.getAttribute('lang'), page.getAttribute('dir')]).toEqual(['ar', 'rtl'])
    for (const part of [screen.getByRole('navigation').closest('[lang]')!, screen.getByRole('contentinfo')])
      expect([part.getAttribute('lang'), part.getAttribute('dir')]).toEqual(['en', 'ltr'])
    expect(screen.getByRole('link', { name: 'النهاردة' })).toHaveAttribute('lang', 'ar')
  })

  it('says the new day when the door moves', () => {
    draw()
    expect(door().getByRole('heading', { level: 2 }).parentElement).toHaveAttribute('aria-live', 'polite')
  })
})

describe('the light', () => {
  const lamps = () => [...document.querySelectorAll('.lamps > span')].map((l) => l.className)

  it('shines through the wood on every day I watched', () => {
    draw('4-1', '4-14', '1-1')
    expect(document.querySelectorAll('.screen .shine')).toHaveLength(3)
    expect(document.querySelectorAll('.screen .day.in')).toHaveLength(3)
  })

  it('lights the lamp of a month I started, and makes it bright when I have seen all of it', () => {
    const nasi = MONTHS.at(-1)!
    draw('1-1', ...nasi.days.map((d) => d.id))
    expect(lamps()).toHaveLength(13)
    expect(lamps()).toEqual(['half', ...Array(11).fill('off'), 'on'])
  })
})
