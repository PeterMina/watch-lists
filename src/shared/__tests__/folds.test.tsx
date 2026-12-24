// The chapters of a long list that open and close: on Conan Pace and Marvel Pace, by really clicking.

import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ConanPace from '../../lists/conan/ConanPace'
import { arcRows, conanList } from '../../lists/conan/model'
import MarvelPace from '../../lists/marvel/MarvelPace'
import { writeStored } from '../storage'

const show = (page: 'conan' | 'marvel') =>
  render(<MemoryRouter>{page === 'conan' ? <ConanPace /> : <MarvelPace />}</MemoryRouter>).container
const part = (id: string) => document.getElementById(id)!
const isOpen = (id: string) => part(id).querySelector('details')!.open
const openOnes = () => [...document.querySelectorAll('details[open]')].map((d) => d.parentElement!.id)
const title = (id: string) => part(id).querySelector('summary')!
/** The browser tells the page about it a moment later */
const press = async (el: Element) => {
  await act(async () => {
    fireEvent.click(el)
    await new Promise((r) => setTimeout(r, 0))
  })
}

/** Every tick of the first Conan arc */
const firstArc = arcRows(conanList, 0).flatMap((r) =>
  r.kind === 'case' ? r.c.eps.map(String) : r.entry.items.map((x) => x.key),
)
const conanTicks = (keys: string[]) =>
  localStorage.setItem('conan-pace-v1', JSON.stringify({ watched: Object.fromEntries(keys.map((k) => [k, true])) }))

let scrolled: string[] = []
beforeEach(() => {
  scrolled = []
  Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
    scrolled.push(this.id)
  })
})
afterEach(() => {
  localStorage.clear()
  window.location.hash = ''
})

describe.each([
  ['conan', 'arc-1', 'arc-3'],
  ['marvel', 'phase-1', 'phase-3'],
] as const)('%s', (page, here, other) => {
  it('starts with only the chapter I am in open', () => {
    show(page)
    expect(openOnes()).toEqual([here])
  })

  it('a title opens its chapter and closes it again; the others stay as they are', async () => {
    show(page)
    await press(title(other))
    expect(openOnes()).toEqual([here, other])
    await press(title(here))
    expect(openOnes()).toEqual([other])
    await press(title(other))
    expect(openOnes()).toEqual([])
  })

  it('stays the way I left it when I tick something', async () => {
    show(page)
    await press(title(other))
    await press(title(here))
    await press(part(other).querySelector('button[aria-pressed="false"]')!)
    expect(openOnes()).toEqual([other])
  })

  it('a link to a chapter opens it, also when it was closed by hand', async () => {
    show(page)
    for (const link of document.querySelectorAll(`a[href="#${other}"]`)) {
      await press(link)
      expect(isOpen(other)).toBe(true)
      await press(title(other))
      expect(isOpen(other)).toBe(false)
    }
    expect(document.querySelectorAll(`a[href="#${other}"]`).length).toBeGreaterThan(1)
  })

  it('a page opened with a link to a chapter starts there', () => {
    window.location.hash = other
    show(page)
    expect(openOnes()).toEqual([other])
    expect(scrolled).toContain(other)
  })

  it('a link to something else opens the chapter I am in', () => {
    window.location.hash = 'nothing-here'
    show(page)
    expect(openOnes()).toEqual([here])
  })

  it('"Close" inside a long chapter closes it and goes back to its title', async () => {
    show(page)
    vi.spyOn(part(here), 'getBoundingClientRect').mockReturnValue({ top: -4000 } as DOMRect)
    await press(within(part(here)).getByRole('button', { name: /^Close / }))
    expect(openOnes()).toEqual([])
    expect(scrolled).toEqual([here])
    expect(title(here)).toHaveFocus()
  })

  it('"Close" with the title still on the screen moves nothing', async () => {
    show(page)
    vi.spyOn(part(here), 'getBoundingClientRect').mockReturnValue({ top: 300 } as DOMRect)
    await press(within(part(here)).getByRole('button', { name: /^Close / }))
    expect(openOnes()).toEqual([])
    expect(scrolled).toEqual([])
  })

  it('a closed chapter still says how far I am', async () => {
    show(page)
    await press(part(here).querySelector('button[aria-pressed="false"]')!)
    await press(title(here))
    expect(title(here)).toHaveTextContent(/watched 1\b/i)
    expect(within(title(here)).getByRole('heading', { level: 2 })).toBeInTheDocument()
  })
})

it('finishing a chapter opens the next one, and leaves the finished one open under my finger', async () => {
  conanTicks(firstArc.slice(0, -1))
  show('conan')
  expect(openOnes()).toEqual(['arc-1'])
  const last = part('arc-1').querySelector(`[data-ep="${firstArc.at(-1)}"], [data-film="${firstArc.at(-1)}"]`)!
  await press(last)
  expect(openOnes()).toEqual(['arc-1', 'arc-2'])
})

it('a wrong tick taken back far down never opens an earlier chapter: the page would jump', async () => {
  conanTicks(firstArc.slice(0, 2))
  show('conan')
  await press(title('arc-1'))
  await press(title('arc-5'))
  const wrong = part('arc-5').querySelector('.ep')!
  await press(wrong)
  expect(document.querySelector('.arc.current')!.id).toBe('arc-5')
  await press(wrong)
  expect(document.querySelector('.arc.current')!.id).toBe('arc-1')
  expect(openOnes()).toEqual(['arc-5'])
})

describe('when it is not my own tick in the list that moves me on, only the chapter I am in is open', () => {
  const next = { watched: Object.fromEntries(firstArc.map((k) => [k, true])) }

  it('ticks from my other device arrive', () => {
    conanTicks(firstArc.slice(0, 3))
    show('conan')
    expect(openOnes()).toEqual(['arc-1'])
    act(() => writeStored('conan-pace-v1', next, 'cloud'))
    expect(openOnes()).toEqual(['arc-2'])
  })

  it('they also take me back, when I took a tick away there', () => {
    conanTicks(firstArc)
    show('conan')
    expect(openOnes()).toEqual(['arc-2'])
    act(() => writeStored('conan-pace-v1', { watched: { [firstArc[0]]: true } }, 'cloud'))
    expect(openOnes()).toEqual(['arc-1'])
  })

  it('a chapter I opened by hand stays open', async () => {
    show('conan')
    await press(title('arc-7'))
    act(() => writeStored('conan-pace-v1', next, 'cloud'))
    expect(openOnes()).toEqual(['arc-2', 'arc-7'])
  })

  it('a loaded ticks file, also after I ticked something', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    show('marvel')
    await press(part('phase-1').querySelector('button[aria-pressed="false"]')!)
    const text = JSON.stringify({ page: 'Marvel Pace', watched: ['thor-ragnarok'] })
    await press(screen.getByRole('button', { name: /load/i }))
    fireEvent.change(screen.getByTestId('load-file'), { target: { files: [new File([text], 'ticks.json')] } })
    await screen.findByText(/^Loaded 1 tick/)
    expect(document.querySelector('.section.current')!.id).toBe('phase-3')
    expect(openOnes()).toEqual(['phase-3'])
  })

  it('there and back between the two orders of Marvel', async () => {
    show('marvel')
    await press(part('phase-1').querySelector('button[aria-pressed="false"]')!)
    await press(screen.getByRole('button', { name: 'Story order' }))
    const here = document.querySelector('.section.current')!.id
    expect(openOnes()).toEqual([here])
    await press(screen.getByRole('button', { name: 'Release order' }))
    expect(openOnes()).toEqual(['phase-1'])
  })
})

it('with the first arc done, the page starts with the second one open', () => {
  conanTicks(firstArc)
  show('conan')
  expect(openOnes()).toEqual(['arc-2'])
})

it('the other order of Marvel has other chapters: the one I am in is open', async () => {
  show('marvel')
  await press(screen.getByRole('button', { name: 'Story order' }))
  const here = document.querySelector('.section.current')!.id
  expect(here).not.toBe('phase-1')
  expect(isOpen(here)).toBe(true)
})
