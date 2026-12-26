import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { bookOf } from '../lists/bible/model'
import { bibleSummary } from '../lists/bible/state'
import { BibleCard } from './BibleCard'

const draw = (last = '', ...watched: string[]) =>
  render(
    <MemoryRouter>
      <BibleCard bible={bibleSummary({ last, watched: new Set(watched) })} />
    </MemoryRouter>,
  )
const jonah = bookOf(37).episodes.map((e) => e.id)

describe('the الكتاب المقدس card', () => {
  it('says the next chapter and how far I am', () => {
    draw('50', '50-1', '50-2', ...jonah)
    const card = screen.getByRole('article')
    expect(card).toHaveTextContent('Next up')
    expect(screen.getByText('إنجيل يوحنا، الأصحاح ٣')).toHaveAttribute('dir', 'rtl')
    expect(card).toHaveTextContent(/6 of \d+ episodes watched/)
    expect(screen.getByRole('link', { name: 'Open الكتاب المقدس' })).toHaveAttribute('href', '/holy-bible')
  })

  it('has all the books on small shelves, with how much of each I watched', () => {
    draw('50', '50-1', '50-2', ...jonah)
    expect(document.querySelectorAll('.spines i')).toHaveLength(73)
    expect(document.querySelectorAll('.spines i.done')).toHaveLength(1)
    expect(document.querySelectorAll('.spines i.some')).toHaveLength(1)
  })

  it('before the first tick', () => {
    draw()
    expect(screen.getByText('Nothing ticked yet.')).toBeInTheDocument()
    expect(document.querySelectorAll('.spines i.some, .spines i.done')).toHaveLength(0)
  })
})
