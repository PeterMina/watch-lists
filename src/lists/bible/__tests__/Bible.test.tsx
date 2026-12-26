// Draws the whole Bible page in a test browser and clicks through it.

import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { writeStored } from '../../../shared/storage'
import Bible from '../Bible'
import { BOOKS, bookOf } from '../model'
import { STORAGE_KEY } from '../state'

const screenWidth = (px: number) => {
  window.innerWidth = px
  window.dispatchEvent(new Event('resize'))
}
beforeEach(() => screenWidth(1280))

function draw(last = '', ...watched: string[]) {
  if (watched.length) localStorage.setItem(STORAGE_KEY, JSON.stringify({ watched, last }))
  return render(
    <MemoryRouter>
      <Bible />
    </MemoryRouter>,
  )
}
const all = (n: number) => bookOf(n).episodes.map((e) => e.id)
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
const top = () => within(screen.getByRole('banner'))
const spine = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}، (شفت|خلّصته)`) })
const openBook = () => within(document.querySelector<HTMLElement>('.open')!)
const chapter = (n: number) =>
  openBook().getByRole('checkbox', { name: new RegExp(`^شفت (الأصحاح|المزمور) ${ar(n)}$`) })
const ar = (n: number) => n.toLocaleString('ar-EG', { useGrouping: false })

describe('the top of the page', () => {
  it('starts at the first chapter of the Bible', () => {
    draw()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('الكتاب المقدس')
    expect(top().getByText('ابدأ من هنا')).toBeInTheDocument()
    expect(top().getByRole('button', { name: 'التكوين، الأصحاح ١' })).toBeInTheDocument()
  })

  it('goes on after my last tick, with its video', () => {
    draw('50', '50-1', '50-2', '50-3')
    expect(top().getByText('كمّل من هنا')).toBeInTheDocument()
    expect(top().getByRole('button', { name: 'إنجيل يوحنا، الأصحاح ٤' })).toBeInTheDocument()
    const link = top().getByRole('link', { name: /^شوف/ })
    expect(link).toHaveAttribute('href', 'https://www.youtube.com/watch?v=RPWg8oAt6aU')
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('takes a tick and moves on', () => {
    draw('50', '50-1')
    fireEvent.click(top().getByRole('button', { name: 'شفته' }))
    expect(stored()).toEqual({ watched: ['50-1', '50-2'], last: '50' })
    expect(top().getByRole('button', { name: 'إنجيل يوحنا، الأصحاح ٣' })).toBeInTheDocument()
  })

  it('takes a double tap as one tick, not also the next chapter', () => {
    draw('50', '50-1')
    const seen = top().getByRole('button', { name: 'شفته' })
    fireEvent.click(seen, { detail: 1 })
    fireEvent.click(seen, { detail: 2 })
    expect(stored().watched).toEqual(['50-1', '50-2'])
    fireEvent.click(seen, { detail: 1 })
    expect(stored().watched).toEqual(['50-1', '50-2', '50-3'])
  })

  it('has both parts of a chapter in two videos', () => {
    draw('49', '48-1', ...all(48))
    fireEvent.click(spine('إنجيل لوقا'))
    expect(
      top()
        .getAllByRole('link')
        .map((a) => a.getAttribute('href')),
    ).toEqual(['https://www.youtube.com/watch?v=7a7nCJoEdLc', 'https://www.youtube.com/watch?v=1IgrW-jpvTE'])
  })

  it('opens the book it talks about', () => {
    draw('50', '50-1')
    fireEvent.click(top().getByRole('button', { name: 'إنجيل يوحنا، الأصحاح ٢' }))
    expect(openBook().getByRole('heading', { name: 'إنجيل يوحنا' })).toHaveFocus()
  })

  it('the last tick of all: the button goes, and the keyboard is on the words in its place', () => {
    const ids = BOOKS.flatMap((b) => b.episodes.map((e) => e.id))
    draw('73', ...ids.slice(0, -1))
    const seen = top().getByRole('button', { name: 'شفته' })
    seen.focus()
    fireEvent.click(seen)
    expect(top().getByText('خلّصت الكتاب المقدس كله')).toHaveFocus()
  })

  it('says so when everything is seen', () => {
    draw('73', ...BOOKS.flatMap((b) => b.episodes.map((e) => e.id)))
    expect(top().getByText('خلّصت الكتاب المقدس كله')).toBeInTheDocument()
    expect(top().queryByRole('link')).toBeNull()
  })
})

describe('the shelves', () => {
  it('have all the books, and say how far I am in each', () => {
    draw('50', '50-1', '50-2', '50-3', ...all(37))
    expect(document.querySelectorAll('.book')).toHaveLength(73)
    expect(spine('إنجيل يوحنا')).toHaveAccessibleName('إنجيل يوحنا، شفت ٣ من ٢١')
    expect(spine('إنجيل يوحنا')).toHaveClass('some')
    expect(spine('يونان')).toHaveAccessibleName('يونان، خلّصته')
    expect(spine('يونان')).toHaveClass('done')
    expect(spine('التكوين')).not.toHaveClass('some')
  })

  it('name each group on the plank under it', () => {
    draw()
    const labels = [...document.querySelectorAll('.plank')].map((p) => p.textContent)
    expect(labels).toEqual([
      'أسفار موسى',
      'التاريخ',
      'الحكمة والشعر',
      'الأنبياء',
      'المكابيين',
      'الأناجيل والأعمال',
      'رسائل بولس',
      'الرسائل الجامعة',
      'الرؤيا',
    ])
  })

  it('are drawn again when the screen turns', () => {
    draw()
    expect(document.querySelectorAll('.shelf')).toHaveLength(3)
    act(() => screenWidth(390))
    expect(document.querySelectorAll('.shelf').length).toBeGreaterThan(6)
  })

  it('count everything under them', () => {
    draw('37', ...all(37))
    expect(screen.getByText(/^شفت ٤ من [٠-٩]+ حلقة، وخلّصت سفر واحد$/)).toBeInTheDocument()
  })
})

describe('an open book', () => {
  it('opens under its own shelf, one at a time, and closes', () => {
    draw()
    expect(document.querySelector('.open')).toBeNull()
    fireEvent.click(spine('إنجيل يوحنا'))
    expect(spine('إنجيل يوحنا')).toHaveAttribute('aria-expanded', 'true')
    const shelf = document.querySelector('.open')!.previousElementSibling!
    expect(shelf).toHaveClass('shelf')
    expect(within(shelf as HTMLElement).getByRole('button', { name: /^إنجيل يوحنا/ })).toBeInTheDocument()

    fireEvent.click(spine('التكوين'))
    expect(document.querySelectorAll('.open')).toHaveLength(1)
    expect(openBook().getByRole('heading', { name: 'التكوين' })).toBeInTheDocument()

    fireEvent.click(spine('التكوين'))
    expect(document.querySelector('.open')).toBeNull()
  })

  it('closes from its end too, and goes back to its place on the shelf', () => {
    draw()
    fireEvent.click(spine('إنجيل يوحنا'))
    fireEvent.click(openBook().getByRole('button', { name: 'اقفل السفر' }))
    expect(document.querySelector('.open')).toBeNull()
    expect(spine('إنجيل يوحنا')).toHaveFocus()
  })

  it('has a video and a tick for every chapter', () => {
    draw('50', '50-1')
    fireEvent.click(spine('إنجيل يوحنا'))
    expect(openBook().getByText('٢١ أصحاح، فيديو لكل أصحاح')).toBeInTheDocument()
    expect(openBook().getAllByRole('checkbox')).toHaveLength(21)
    expect(chapter(1)).toBeChecked()
    expect(openBook().getByRole('link', { name: /^شوف الأصحاح ٣، [٠-٩]+ دقيقة$/ })).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=igXWLqkL1js',
    )
    fireEvent.click(chapter(9))
    expect(stored().watched).toEqual(['50-1', '50-9'])
    expect(openBook().getByText('شفت ٢ من ٢١')).toBeInTheDocument()
    fireEvent.click(chapter(9))
    expect(stored().watched).toEqual(['50-1'])
  })

  it('shows its own next chapter, also when I am in another book', () => {
    draw('50', '50-1', '37-1')
    fireEvent.click(spine('يونان'))
    expect(openBook().getByRole('heading', { name: 'الأصحاح ٢' })).toBeInTheDocument()
    fireEvent.click(openBook().getByRole('button', { name: 'شفته' }))
    expect(openBook().getByRole('heading', { name: 'الأصحاح ٣' })).toBeInTheDocument()
    expect(stored()).toEqual({ watched: ['50-1', '37-1', '37-2'], last: '37' })
  })

  it('says so when it is finished', () => {
    draw('37', ...all(37))
    fireEvent.click(spine('يونان'))
    expect(openBook().getByText('خلّصت السفر ده')).toBeInTheDocument()
    expect(openBook().queryByRole('button', { name: 'شفته' })).toBeNull()
  })

  it('finished with the button: the button goes, and the keyboard is on the book, not lost', () => {
    draw('37', '37-1', '37-2', '37-3')
    fireEvent.click(spine('يونان'))
    const seen = openBook().getByRole('button', { name: 'شفته' })
    seen.focus()
    fireEvent.click(seen)
    expect(openBook().getByText('خلّصت السفر ده')).toBeInTheDocument()
    expect(openBook().getByRole('heading', { name: 'يونان' })).toHaveFocus()
  })

  it('stays as it is when the screen turns, with the keyboard on the same chapter', () => {
    act(() => screenWidth(390))
    draw()
    fireEvent.click(spine('إشعياء'))
    const before = [document.querySelector('.open'), chapter(21)] as const
    before[1].focus()
    act(() => screenWidth(844))
    expect(document.querySelector('.open')).toBe(before[0])
    expect(before[1]).toHaveFocus()
    expect(before[0]!.previousElementSibling).toContainElement(spine('إشعياء'))
  })

  it('keeps the chapter I tick under my finger when what is above it grows', () => {
    draw('17', '17-7')
    fireEvent.click(spine('أستير'))
    const tick = chapter(8)
    // the test browser has no layout: after the tick, everything is 100px lower
    vi.spyOn(tick, 'getBoundingClientRect')
      .mockReturnValueOnce(new DOMRect(0, 400))
      .mockReturnValue(new DOMRect(0, 500))
    const scroll = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    fireEvent.click(tick)
    expect(scroll).toHaveBeenCalledExactlyOnceWith({ top: 100, behavior: 'instant' })
  })

  it('a chapter in two videos: two links under one tick', () => {
    draw()
    fireEvent.click(spine('إنجيل لوقا'))
    const parts = openBook().getAllByRole('link', { name: /^شوف الأصحاح ١، الجزء/ })
    expect(parts.map((a) => a.getAttribute('aria-label'))).toEqual([
      'شوف الأصحاح ١، الجزء الأول، ٢٤ دقيقة',
      'شوف الأصحاح ١، الجزء التاني، ١٣ دقيقة',
    ])
    expect(openBook().getAllByRole('checkbox')).toHaveLength(24)
    expect(parts[0].closest('li')).toHaveClass('wide')
  })

  it('a video about four chapters: one place and one tick for them all', () => {
    draw()
    fireEvent.click(spine('أيوب'))
    expect(openBook().getByRole('link', { name: 'شوف الأصحاحات ٢٥–٢٨، ٣٢ دقيقة' })).toBeInTheDocument()
    fireEvent.click(openBook().getByRole('checkbox', { name: 'شفت الأصحاحات ٢٥–٢٨' }))
    expect(stored().watched).toEqual(['20-25'])
    expect(openBook().getByText('شفت ١ من ٢٦')).toBeInTheDocument()
  })

  it('calls the psalms by their name', () => {
    draw()
    fireEvent.click(spine('المزامير'))
    expect(chapter(23)).toBeInTheDocument()
    expect(openBook().getByRole('heading', { name: 'المزمور ١' })).toBeInTheDocument()
  })

  it('has the introduction before chapter 1', () => {
    draw()
    fireEvent.click(spine('أعمال الرسل'))
    const ticks = openBook()
      .getAllByRole('checkbox')
      .map((c) => c.getAttribute('aria-label'))
    expect(ticks.slice(0, 2)).toEqual(['شفت المقدمة', 'شفت الأصحاح ١'])
  })

  it('follows a tick from the account', () => {
    draw('50', '50-1')
    fireEvent.click(spine('إنجيل يوحنا'))
    act(() => writeStored(STORAGE_KEY, { watched: ['50-1', '50-2'], last: '50' }, 'cloud'))
    expect(chapter(2)).toBeChecked()
    expect(top().getByRole('button', { name: 'إنجيل يوحنا، الأصحاح ٣' })).toBeInTheDocument()
  })
})

describe('the foot of the page', () => {
  it('says whose videos they are, and who made the page', () => {
    draw()
    const foot = screen.getByRole('contentinfo')
    expect(foot).toHaveTextContent('Father Luka Maher')
    expect(foot).toHaveTextContent('Made by Peter Mina in December 2026')
  })

  it('clears after asking', () => {
    draw('50', '50-1')
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: 'Clear my ticks' }))
    expect(stored()).toEqual({ watched: [], last: '' })
    expect(top().getByText('ابدأ من هنا')).toBeInTheDocument()
  })
})
