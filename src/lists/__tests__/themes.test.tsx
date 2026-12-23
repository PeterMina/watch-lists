// Each list has its theme picture. It's only decoration, and its photographer is named on the page.

import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import ConanPace from '../conan/ConanPace'
import MarvelPace from '../marvel/MarvelPace'
import OnePaceLog from '../one-pace/OnePaceLog'

describe.each([
  { name: 'Conan Pace', Page: ConanPace, by: 'Timo Volz', photo: 'qbAgdPVDD3Y' },
  { name: 'One Pace Log', Page: OnePaceLog, by: 'Rafael Garcin', photo: 'NJCEGWjzA38' },
  { name: 'Marvel Pace', Page: MarvelPace, by: 'Nadja Uzelac', photo: '0FckORbGMhU' },
])('the picture on $name', ({ Page, by, photo }) => {
  it('is hidden from screen readers, and names its photographer', () => {
    const { container } = render(
      <MemoryRouter>
        <Page />
      </MemoryRouter>,
    )
    expect(container.querySelectorAll('.art')).toHaveLength(1)
    expect(container.querySelector('.art')).toHaveAttribute('aria-hidden', 'true')
    const credit = screen.getByRole('link', { name: by })
    expect(credit.getAttribute('href')).toMatch(new RegExp(`^https://unsplash\\.com/photos/.*-${photo}$`))
  })
})
