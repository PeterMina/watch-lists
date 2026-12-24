// The menu at the top of every list.

import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { ListsNav } from '../ListsNav'

afterEach(() => vi.restoreAllMocks())

it('opens where you are, so the list you are on is never off the edge of a phone', () => {
  // jsdom has no sizes: every name is 100 wide, and the row starts after "All my lists"
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    const row = this.closest('nav')!.querySelector('span')!
    return this === row ? 90 : 90 + 100 * [...row.children].indexOf(this)
  })
  render(
    <MemoryRouter>
      <ListsNav current="deepstash-log" />
    </MemoryRouter>,
  )
  const here = screen.getByRole('link', { name: 'Deepstash Log' })
  expect(here).toHaveAttribute('aria-current', 'page')
  expect(here.parentElement!.scrollLeft).toBe(600 - 24)
})
