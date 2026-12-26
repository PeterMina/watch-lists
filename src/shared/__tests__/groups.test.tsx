import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { Groups, type GroupInfo } from '../Groups'
import { Posters } from '../Posters'
import { spansOf } from '../spans'

describe('how wide the groups of a row are', () => {
  it('as they were told, when all are closed', () => {
    expect(spansOf([7, 5], [false, false])).toEqual([7, 5])
    expect(spansOf([1, 1, 1], [false, false, false])).toEqual([4, 4, 4])
    expect(spansOf([1], [false])).toEqual([12])
  })

  it('an open one gets the whole row, and leaves no hole beside the others', () => {
    expect(spansOf([7, 5], [true, false])).toEqual([12, 12])
    expect(spansOf([1, 1, 1], [true, false, false])).toEqual([12, 6, 6])
    expect(spansOf([1, 1, 1], [false, true, false])).toEqual([12, 12, 12])
    expect(spansOf([1, 1, 1], [true, false, true])).toEqual([12, 12, 12])
  })
})

const group = (id: string): GroupInfo => ({
  id,
  name: id,
  side: `${id}: 3 days`,
  posters: <p>{id} posters</p>,
  cards: <p>{id} cards</p>,
})

describe('groups that open and close', () => {
  const draw = () =>
    render(
      <Groups
        rows={[
          [
            { span: 7, group: group('Fruit') },
            { span: 5, group: group('Bread') },
          ],
        ]}
      />,
    )
  const button = (name: string) => screen.getByRole('button', { name })

  it('show their posters, and the cards when I press the name', () => {
    draw()
    expect(screen.getByRole('heading', { level: 2, name: 'Fruit' })).toBeInTheDocument()
    expect(button('Fruit')).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(button('Fruit'))
    expect(button('Fruit')).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Fruit cards')).toBeInTheDocument()
    expect(screen.queryByText('Fruit posters')).toBeNull()
    expect(screen.getByText('Bread posters')).toBeInTheDocument()
    fireEvent.click(button('Fruit'))
    expect(screen.getByText('Fruit posters')).toBeInTheDocument()
  })

  it('two can be open at once', () => {
    draw()
    fireEvent.click(button('Fruit'))
    fireEvent.click(button('Bread'))
    expect(screen.getByText('Fruit cards')).toBeInTheDocument()
    expect(screen.getByText('Bread cards')).toBeInTheDocument()
  })

  it('close from the end of the cards too, and the keyboard is back at the name', () => {
    draw()
    fireEvent.click(button('Fruit'))
    fireEvent.click(button('Close Fruit'))
    expect(screen.getByText('Fruit posters')).toBeInTheDocument()
    expect(button('Fruit')).toHaveFocus()
  })
})

describe('posters side by side', () => {
  const poster = (id: string, to = `/${id}`) => ({ id, to, name: id, art: <i />, peek: `${id} is next` })
  const draw = (onOver?: (id: string | null) => void) =>
    render(
      <MemoryRouter>
        <Posters
          label="Fruit"
          now="pear"
          onOver={onOver}
          posters={[poster('apple'), poster('pear'), poster('fig', 'https://example.com/fig')]}
        />
      </MemoryRouter>,
    )
  const open = () => [...document.querySelectorAll('.world.on')].map((a) => a.querySelector('.name')!.textContent)
  const link = (name: RegExp) => screen.getByRole('link', { name })

  it('one stands open; the one I point at opens instead, until I leave', () => {
    draw()
    expect(open()).toEqual(['pear'])
    fireEvent.pointerOver(link(/^apple/), { pointerType: 'mouse' })
    expect(open()).toEqual(['apple'])
    fireEvent.pointerLeave(screen.getByRole('navigation', { name: 'Fruit' }))
    expect(open()).toEqual(['pear'])
  })

  it('a finger opens nothing: a tap goes straight to the page', () => {
    draw()
    const apple = link(/^apple/)
    fireEvent.pointerOver(apple, { pointerType: 'touch' })
    // a tap gives it the focus too, but not the kind the keyboard gives
    vi.spyOn(apple, 'matches').mockReturnValue(false)
    fireEvent.focus(apple)
    expect(open()).toEqual(['pear'])
  })

  it('the keyboard opens them too', () => {
    draw()
    act(() => link(/^apple/).focus())
    expect(open()).toEqual(['apple'])
    act(() => link(/^apple/).blur())
    expect(open()).toEqual(['pear'])
  })

  it('tells the page which one it is, and when it is none', () => {
    const onOver = vi.fn()
    draw(onOver)
    fireEvent.pointerOver(link(/^apple/), { pointerType: 'mouse' })
    fireEvent.pointerLeave(screen.getByRole('navigation', { name: 'Fruit' }))
    expect(onOver.mock.calls).toEqual([['apple'], [null]])
  })

  it('go to a page here, or to another site in a new tab', () => {
    draw()
    expect(link(/^pear/)).toHaveAttribute('href', '/pear')
    expect(link(/^pear/)).not.toHaveAttribute('target')
    expect(link(/^fig/)).toHaveAttribute('href', 'https://example.com/fig')
    expect(link(/^fig/)).toHaveAttribute('target', '_blank')
  })
})
