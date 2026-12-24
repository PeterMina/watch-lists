// Draws the whole Boot.dev Log page in a test browser, with the real path, and clicks through it.

import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BootdevLog from '../BootdevLog'
import { bootdevPath, STORAGE_KEY } from '../state'

const { steps, stages } = bootdevPath
const idsOf = (number: number) => steps[number - 1].items.map((i) => i.id)
const all = steps.flatMap((s) => s.items.map((i) => i.id))
const lessonsOf = (number: number, chapter: number) => steps[number - 1].items[chapter - 1].lessons
const others = bootdevPath.more.flatMap((g) => g.steps)
const learnC = others[0]

function draw(watched?: string[]) {
  if (watched) localStorage.setItem(STORAGE_KEY, JSON.stringify({ watched }))
  return render(
    <MemoryRouter>
      <BootdevLog />
    </MemoryRouter>,
  )
}
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')?.watched
const card = (number: number) => document.getElementById(`step-${steps[number - 1].id}`)!
const box = (number: number, name: RegExp) => within(card(number)).getByRole('checkbox', { name })
const part = (name: string) => screen.getByRole('region', { name })
const button = (within_: string, name: RegExp) => within(part(within_)).getByRole('button', { name })

/** jsdom has no screen sizes: this one says yes to the phone question. */
const phone = () =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('max-width'),
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
beforeEach(() => vi.stubGlobal('scrollBy', vi.fn()))
afterEach(() => vi.unstubAllGlobals())

describe('before you start', () => {
  it('points at the first chapter, and nothing is ticked', () => {
    draw()
    expect(part('Start here')).toHaveTextContent('Learn Python for BeginnersChapter 1 of 15: Introduction')
    expect(part('Start here')).toHaveTextContent("I'm new here. Where do I start?")
    expect(screen.getByText('0 of 195 chapters and projects done')).toBeInTheDocument()
    // every chapter and project, and the lessons of the chapter you're in
    expect(document.querySelectorAll('input[id^="tick-"]')).toHaveLength(Object.keys(bootdevPath.byId).length)
    expect(document.querySelectorAll('.lessons input')).toHaveLength(lessonsOf(1, 1).length)
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0)
    expect(document.title).toMatch(/^Boot\.dev Log/)
  })

  it('links to the course itself, in a new tab', () => {
    draw()
    const [enter] = screen.getAllByRole('link', { name: 'Enter Course' })
    expect(enter).toHaveAttribute('href', 'https://www.boot.dev/courses/learn-python-beginners')
    expect(enter).toHaveAttribute('target', '_blank')
  })
})

describe('ticking', () => {
  it('"I finished this chapter" ticks it and goes on to the next one', () => {
    draw([...idsOf(1), ...idsOf(2), ...idsOf(3), ...idsOf(4).slice(0, 4)])
    expect(part('Next up')).toHaveTextContent('Learn GitChapter 5 of 11: Branching')
    expect(part('Next up')).toHaveTextContent("I finished chapter 4 of Learn Git. What's next?")
    fireEvent.click(screen.getByRole('button', { name: 'I finished this chapter' }))
    expect(part('Next up')).toHaveTextContent('Chapter 6 of 11: Merge')
    expect(part('Next up')).toHaveTextContent("I finished chapter 5 of Learn Git. What's next?")
    expect(box(4, /Branching/)).toBeChecked()
    expect(stored()).toContain('learn-git/branching')
  })

  it('a tick and an untick are both kept', () => {
    draw()
    fireEvent.click(box(4, /Setup/))
    expect(stored()).toEqual(['learn-git/setup'])
    expect(within(card(4)).getByText('1 of 11 chapters')).toBeInTheDocument()
    fireEvent.click(box(4, /Setup/))
    expect(stored()).toEqual([])
  })

  it('counts the first chapter in the singular', () => {
    draw(idsOf(1).slice(0, 1))
    expect(part('What you have done so far')).toHaveTextContent('1chapter done')
  })

  it('does not call you new when you ticked something further on', () => {
    draw(['learn-git/setup'])
    expect(part('Next up')).not.toHaveTextContent("I'm new here")
    expect(part('Next up')).toHaveTextContent('What should I do next?')
  })

  it('Clear, after a Yes, empties the page and what is stored', () => {
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
    draw([...idsOf(1), ...idsOf(2)])
    fireEvent.click(screen.getByRole('button', { name: 'Clear my ticks' }))
    expect(stored()).toEqual([])
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0)
    expect(part('Start here')).toBeInTheDocument()
  })

  it('what you tick stays under your finger when the page above it grows', () => {
    draw(idsOf(1).slice(1))
    const chapter = box(1, /Introduction/)
    const tops = [300, 500]
    chapter.getBoundingClientRect = () => ({ top: tops.shift() }) as DOMRect
    fireEvent.click(chapter)
    expect(window.scrollBy).toHaveBeenCalledWith({ top: 200, behavior: 'instant' })
  })

  it('the gem and the bars fill with your ticks', () => {
    const { container } = draw([...idsOf(1), ...idsOf(4).slice(0, 1)])
    const light = container.querySelector('.beam .gem clipPath rect')!
    expect(Number(light.getAttribute('y'))).toBeCloseTo(39 - (34 * 16) / 195)
    const width = (sel: string) => parseFloat(container.querySelector<HTMLElement>(sel)!.style.width)
    expect(width('.prog .bar i')).toBeCloseTo(1600 / 195)
    expect(width(`#step-${steps[0].id} .meter i i`)).toBe(100)
    expect(width(`#step-${steps[3].id} .meter i i`)).toBeCloseTo(100 / 11)
  })

  it('says where you are, and what is done', () => {
    draw(idsOf(1))
    expect(within(card(1)).getByText('Done')).toBeInTheDocument()
    expect(within(card(2)).getByText('You are here')).toBeInTheDocument()
    expect(card(2)).toHaveClass('now')
  })

  it('a project of your own is one tick', () => {
    draw(steps.slice(0, 10).flatMap((s) => s.items.map((i) => i.id)))
    expect(part('Next up')).toHaveTextContent('Personal Project 1Make something of your own')
    fireEvent.click(screen.getByRole('button', { name: 'I finished this project' }))
    expect(within(card(11)).getByText('Finished')).toBeInTheDocument()
    expect(part('Next up')).toHaveTextContent('Learn GoChapter 1 of 17')
  })

  it('says so when the whole path is done', () => {
    draw(all)
    expect(part('You finished the path')).toHaveTextContent('Every one of the 24 stops is done.')
    expect(screen.queryByRole('button', { name: /^I finished this/ })).toBeNull()
    expect(screen.getByText('195 of 195 chapters and projects done')).toBeInTheDocument()
    expect(screen.queryByText('You are here')).toBeNull()
  })
})

describe('the walls', () => {
  it('count what you have done, with a gold card for each finished stop', () => {
    draw([...idsOf(1), ...idsOf(3), ...idsOf(4).slice(0, 2)])
    const sofar = part('What you have done so far')
    const [tiles, gold] = within(sofar).getAllByRole('list')
    expect(
      within(tiles)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['20chapters done', '1of 16 courses done', '1of 8 projects done', '0of 29 more done'])
    expect(
      within(gold)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Learn Python for BeginnersAll 15 chapters', 'Build a BookBotAll 3 chapters'])
  })

  it('a project of your own is not a chapter', () => {
    draw(idsOf(11))
    const sofar = part('What you have done so far')
    expect(sofar).toHaveTextContent('0chapters done0of 16 courses done1of 8 projects done')
    expect(within(sofar).getByRole('button', { name: /Your own project$/ })).toBeInTheDocument()
  })

  it('have no gold cards before anything is finished', () => {
    draw(idsOf(1).slice(1))
    expect(within(part('What you have done so far')).queryByRole('button')).toBeNull()
  })

  it('split the path in three, every stop once and in order', () => {
    draw(idsOf(1))
    const numbers = stages.flatMap((s) =>
      [...part(s.name).querySelectorAll('.card h3')].map((h) => parseInt(h.textContent!)),
    )
    expect(numbers).toEqual(steps.map((s) => s.number))
    expect(button('Python and the basics', /^Python and the basics/)).toHaveTextContent('1 of 11 done')
    expect(button('Python and the basics', /^Ready for the job/)).toHaveTextContent('0 of 6 done')
  })

  it('the box of the part you are in goes to the stop you are at', () => {
    draw([...idsOf(1), ...idsOf(2)])
    fireEvent.click(button('Python and the basics', /^Python and the basics/))
    expect(card(3)).toHaveFocus()
  })

  it('draw a different emblem for every stop and every other course', () => {
    const { container } = draw()
    const drawings = [...container.querySelectorAll('.card > .emblem')].map((e) => e.innerHTML)
    expect(drawings).toHaveLength(53)
    expect(new Set(drawings).size).toBe(53)
    expect(drawings).not.toContain('')
  })
})

describe('on a phone', () => {
  const head = (number: number) =>
    within(card(number)).getByRole('button', { name: `${number}. ${steps[number - 1].name}` })
  beforeEach(phone)

  it('only the card you are at is open, and a card opens and closes', () => {
    draw(idsOf(1))
    expect(head(2)).toHaveAttribute('aria-expanded', 'true')
    expect(head(1)).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(head(5))
    expect(head(5)).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(head(2))
    expect(head(2)).toHaveAttribute('aria-expanded', 'false')
  })

  it('finishing a stop opens the next one, and the one under your finger stays open', () => {
    draw([...idsOf(1), ...idsOf(2).slice(1)])
    fireEvent.click(box(2, /^Ch 1\. The Command Line/))
    expect(head(2)).toHaveAttribute('aria-expanded', 'true')
    expect(head(3)).toHaveAttribute('aria-expanded', 'true')
  })

  it('a box of the path opens its first card and goes to it', () => {
    draw()
    fireEvent.click(button('Python and the basics', /^Go, data and servers/))
    expect(head(12)).toHaveAttribute('aria-expanded', 'true')
    expect(card(12)).toHaveFocus()
  })

  it('Clear opens the first card again, also when you had closed it', () => {
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
    draw(idsOf(1))
    fireEvent.click(head(1))
    fireEvent.click(screen.getByRole('button', { name: 'Clear my ticks' }))
    expect(head(1)).toHaveAttribute('aria-expanded', 'true')
  })

  it('a gold card opens the card of that course, and never closes it', () => {
    draw(idsOf(1))
    for (let i = 0; i < 2; i++) {
      fireEvent.click(button('What you have done so far', /^Learn Python for Beginners/))
      expect(head(1)).toHaveAttribute('aria-expanded', 'true')
      expect(card(1)).toHaveFocus()
    }
  })
})

it('the gate has a stone for every step: gold when it is finished, blue where you are', () => {
  draw([...idsOf(1), ...idsOf(2).slice(0, -1)])
  const stones = () => [...document.querySelectorAll('.gate .stone')].map((s) => s.getAttribute('class')!.trim())
  const rest = Array(steps.length - 2).fill('stone')
  expect(stones()).toEqual(['stone lit', 'stone here', ...rest])
  fireEvent.click(screen.getByRole('button', { name: 'I finished this chapter' }))
  expect(stones()).toEqual(['stone lit', 'stone lit', 'stone here', ...rest.slice(1)])
})

describe('the courses beside the path', () => {
  const cardC = () => document.getElementById(`step-${learnC.id}`)!
  const head = () => within(cardC()).getByRole('button', { name: 'Learn C' })
  const numbers = () => screen.getByText(/of 195 chapters and projects done/).textContent
  const stones = () => [...document.querySelectorAll('.gate .stone')].map((s) => s.getAttribute('class'))

  it('are in groups, folded on a computer too, while the path stays open', () => {
    draw()
    const more = part('More courses')
    expect(within(more).getAllByRole('list', { name: /./ })).toHaveLength(bootdevPath.more.length)
    expect(others.map((s) => within(more).getByRole('button', { name: s.name }).getAttribute('aria-expanded'))).toEqual(
      Array(29).fill('false'),
    )
    expect(within(card(1)).queryByRole('button', { name: /Learn Python/ })).toBeNull()
    expect(cardC()).toHaveClass('fold')
    expect(card(1)).not.toHaveClass('fold')
    fireEvent.click(head())
    expect(head()).toHaveAttribute('aria-expanded', 'true')
    expect(cardC()).toHaveClass('open')
  })

  it('a tick there is kept, and moves nothing on the path', () => {
    draw(idsOf(1))
    const before = [part('Next up').textContent, numbers(), stones()]
    fireEvent.click(within(cardC()).getByRole('checkbox', { name: 'Ch 1. Variables and Types' }))
    expect(stored()).toEqual([...idsOf(1), 'learn-c/variables-and-types'])
    expect([part('Next up').textContent, numbers(), stones()]).toEqual(before)
    expect(cardC()).toHaveTextContent('1 of 14 chapters')
    expect(part('What you have done so far')).toHaveTextContent('16chapters done1of 16 courses done')
  })

  it('ticked before the path is started, the path still says Start here', () => {
    draw(learnC.items.map((i) => i.id))
    expect(part('Start here')).toHaveTextContent('Learn Python for Beginners')
    expect(numbers()).toBe('0 of 195 chapters and projects done')
  })

  it('a finished one gets a gold card, which opens its own card', () => {
    draw(learnC.items.map((i) => i.id))
    const sofar = part('What you have done so far')
    expect(sofar).toHaveTextContent('0of 16 courses done0of 8 projects done1of 29 more done')
    fireEvent.click(within(sofar).getByRole('button', { name: /^Learn C/ }))
    expect(head()).toHaveAttribute('aria-expanded', 'true')
    expect(cardC()).toHaveFocus()
  })

  it('Clear takes their ticks away too, and folds them again', () => {
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
    draw([learnC.items[0].id])
    fireEvent.click(head())
    fireEvent.click(screen.getByRole('button', { name: 'Clear my ticks' }))
    expect(stored() ?? []).toEqual([])
    expect(head()).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('the paths', () => {
  const choose = (name: string) =>
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Learning paths' })).getByRole('button', {
        name: new RegExp(`^${name}`),
      }),
    )
  const chosen = () =>
    within(screen.getByRole('list', { name: 'Learning paths' }))
      .getAllByRole('button', { pressed: true })
      .map((b) => b.querySelector('b')!.textContent)

  it('start with the one it always was, and the whole page follows the one you choose', () => {
    draw([...idsOf(1), ...idsOf(2)])
    expect(chosen()).toEqual(['Backend with Go'])
    choose('Data Analyst')
    expect(chosen()).toEqual(['Data Analyst'])
    expect(screen.getByText('22 of 136 chapters and projects done')).toBeInTheDocument()
    expect(document.querySelectorAll('.gate .stone')).toHaveLength(17)
    expect(part('Working with data')).toHaveTextContent('12. Learn Pandas')
    expect(document.title).toMatch(/^Boot\.dev Log: the Data Analyst path/)
    expect(within(part('More courses')).getByRole('button', { name: 'Learn Go' })).toBeInTheDocument()
    expect(within(part('More courses')).queryByRole('button', { name: 'Learn Pandas' })).toBeNull()
  })

  it('are remembered, and change no tick', () => {
    draw(idsOf(1))
    choose('DevOps')
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({ watched: idsOf(1), path: 'devops' })
    choose('Backend with Go')
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({ watched: idsOf(1), path: 'go' })
  })

  it('a course on two paths needs one tick', () => {
    draw(idsOf(1))
    choose('DevOps')
    expect(card(1)).toHaveTextContent('15 of 15 chapters')
    expect(part('Next up')).toHaveTextContent('Learn Linux')
  })

  it('Clear takes the ticks and leaves you on your path', () => {
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
    draw(idsOf(1))
    choose('DevOps')
    fireEvent.click(screen.getByRole('button', { name: 'Clear my ticks' }))
    expect(stored() ?? []).toEqual([])
    expect(chosen()).toEqual(['DevOps'])
  })
})

describe('the lessons in a chapter', () => {
  const toggle = (number: number, chapter: string) =>
    within(card(number)).getByRole('button', { name: new RegExp(`^Lessons in ${chapter}:`) })
  const lessonsIn = (chapter: string) => screen.queryByRole('list', { name: `Lessons in ${chapter}` })
  const lesson = (chapter: string, name: string) => within(lessonsIn(chapter)!).getByRole('checkbox', { name })

  it('are open in the chapter you are in, and the others open with a click', () => {
    draw()
    expect(lessonsIn('Introduction')).toBeInTheDocument()
    expect(lessonsIn('Variables')).toBeNull()
    fireEvent.click(toggle(1, 'Variables'))
    expect(within(lessonsIn('Variables')!).getAllByRole('checkbox')).toHaveLength(lessonsOf(1, 2).length)
    fireEvent.click(toggle(1, 'Variables'))
    expect(lessonsIn('Variables')).toBeNull()
  })

  it('a tick is kept and counted, and Next up goes on to the next lesson', () => {
    draw(idsOf(1))
    const [one, two] = lessonsOf(2, 1)
    expect(part('Next up')).toHaveTextContent(`Lesson 1 of ${lessonsOf(2, 1).length}: ${one.name}`)
    fireEvent.click(lesson('The Command Line', `1. ${one.name}`))
    expect(stored()).toEqual([...idsOf(1), one.id])
    expect(toggle(2, 'The Command Line')).toHaveTextContent(`1/${lessonsOf(2, 1).length}`)
    expect(part('Next up')).toHaveTextContent(`Lesson 2 of ${lessonsOf(2, 1).length}: ${two.name}`)
    expect(screen.getByText('15 of 195 chapters and projects done')).toBeInTheDocument()
  })

  it('the last tick finishes the chapter, which stays open, and the next chapter opens', () => {
    const { length } = lessonsOf(2, 1)
    draw([
      ...idsOf(1),
      ...lessonsOf(2, 1)
        .slice(0, -1)
        .map((l) => l.id),
    ])
    fireEvent.click(lesson('The Command Line', `${length}. ${lessonsOf(2, 1)[length - 1].name}`))
    expect(stored()).toEqual([...idsOf(1), idsOf(2)[0]])
    expect(box(2, /^Ch 1\./)).toBeChecked()
    expect(lessonsIn('The Command Line')).toBeInTheDocument()
    expect(lessonsIn(steps[1].items[1].name)).toBeInTheDocument()
  })

  it('an untick in a finished chapter takes the tick off the chapter and keeps the other lessons', () => {
    draw(idsOf(1))
    fireEvent.click(toggle(1, 'Introduction'))
    fireEvent.click(lesson('Introduction', `1. ${lessonsOf(1, 1)[0].name}`))
    expect(box(1, /^Ch 1\./)).not.toBeChecked()
    expect(new Set(stored())).toEqual(
      new Set([
        ...idsOf(1).slice(1),
        ...lessonsOf(1, 1)
          .slice(1)
          .map((l) => l.id),
      ]),
    )
  })

  it('"I finished this lesson" ticks one at a time, and with the last one the chapter', () => {
    const { length } = lessonsOf(1, 1)
    draw(
      lessonsOf(1, 1)
        .slice(0, length - 2)
        .map((l) => l.id),
    )
    const press = () => fireEvent.click(screen.getByRole('button', { name: 'I finished this lesson' }))
    press()
    expect(stored()).toEqual(
      lessonsOf(1, 1)
        .slice(0, length - 1)
        .map((l) => l.id),
    )
    press()
    expect(stored()).toEqual([idsOf(1)[0]])
    expect(part('Next up')).toHaveTextContent('Chapter 2 of 15')
  })

  it("the keyboard's place is not lost when the button you pressed goes away", () => {
    // the last lesson before a project of your own, which has no lessons
    const before = steps.slice(0, 10).flatMap((s) => s.items.map((i) => i.id))
    draw([
      ...before.slice(0, -1),
      ...steps[9].items
        .at(-1)!
        .lessons.slice(0, -1)
        .map((l) => l.id),
    ])
    const lessonButton = screen.getByRole('button', { name: 'I finished this lesson' })
    lessonButton.focus()
    fireEvent.click(lessonButton)
    expect(screen.queryByRole('button', { name: 'I finished this lesson' })).toBeNull()
    expect(screen.getByRole('button', { name: 'I finished this project' })).toHaveFocus()
  })

  it('a project of your own has none', () => {
    draw(steps.slice(0, 10).flatMap((s) => s.items.map((i) => i.id)))
    expect(part('Next up')).toHaveTextContent('Personal Project 1')
    expect(part('Next up')).not.toHaveTextContent('Lesson')
    expect(screen.queryByRole('button', { name: 'I finished this lesson' })).toBeNull()
    expect(within(card(11)).queryByRole('button')).toBeNull()
  })
})

describe('the page stays under your finger', () => {
  // every time the page asks where something is, it is 10 lower than before
  const clickMovesBack = (el: Element) => {
    let top = 0
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => ({ top: (top += 10) }) as DOMRect)
    const scrollBy = vi.mocked(window.scrollBy)
    scrollBy.mockClear()
    fireEvent.click(el)
    const calls = scrollBy.mock.calls.length
    vi.restoreAllMocks()
    return calls > 0
  }

  it.each([
    ['ticking a lesson', '.lessons input'],
    ['ticking a chapter', '.ch input'],
    ['opening a chapter', '.ch button'],
    ['choosing a path', '.paths li:last-child button'],
  ])('when %s', (_, selector) => {
    draw()
    expect(clickMovesBack(document.querySelector(selector)!)).toBe(true)
  })
})
