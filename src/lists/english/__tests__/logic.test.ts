import { describe, expect, it } from 'vitest'
import { getProgress, search, setTick, type EnglishState, type FilterId } from '../model'
import { emptyState, englishSummary, parseState, readFileSettings, serializeState, ticksFileOf } from '../state'
import { groupCount, groupMeta, lessonMeta, lessonName, nextLines, progressText, resultText, tickLabel } from '../text'
import { group, list } from './fixture'

const state = (watched: string[], last = watched[watched.length - 1] ?? ''): EnglishState => ({
  watched: new Set(watched),
  last,
})
const panda = ['pandaschool', 'pandastairs', 'pandaplain1', 'pandaplain2']
const find = (query: string, filter: FilterId = 'all') => {
  const r = search(list, filter, query)
  return { found: r.found, names: r.groups.map((g) => g.name), text: resultText(r, filter, query) }
}

describe('Next up', () => {
  const next = (s: EnglishState) => getProgress(list, s).next

  it('is nothing until something is ticked', () => {
    expect(next(emptyState)).toBeNull()
  })

  it('is the first unticked lesson of the movie ticked last', () => {
    expect(next(state(['pandaschool']))).toMatchObject({ lesson: { id: 'pandastairs' }, number: 2 })
    expect(next(state(['pandaschool', 'spidernew11']))).toMatchObject({ lesson: { id: 'spiderold11' } })
  })

  it('goes back to a lesson that was skipped', () => {
    expect(next(state(['pandastairs']))).toMatchObject({ lesson: { id: 'pandaschool' }, number: 1 })
  })

  it('moves to another started movie when this one is finished', () => {
    const p = getProgress(list, state(['pandaschool', 'captaincan1']))
    expect(p.next).toMatchObject({ group: { id: 'panda-school' }, lesson: { id: 'pandastairs' } })
  })

  it('is nothing when the only started movie is finished, and says which one', () => {
    const p = getProgress(list, state(['captaincan1']))
    expect(p.next).toBeNull()
    expect(p.finished?.name).toBe('Captain Canada')
  })

  it('forgets a movie whose only tick was removed', () => {
    const s = setTick(setTick(state(['pandaschool']), 'spidernew11', true), 'spidernew11', false)
    expect(next(s)).toMatchObject({ group: { id: 'panda-school' } })
  })

  it('goes back to the movie you were on when you undo a wrong tick', () => {
    const before = state(['spidernew11', 'pandaschool'])
    const undone = setTick(setTick(before, 'cafelesson1', true), 'cafelesson1', false)
    expect(undone).toEqual(before)
    const finished = state(['spidernew11', 'spiderold11', 'captaincan1'])
    const again = setTick(setTick(finished, 'cafelesson1', true), 'cafelesson1', false)
    expect(getProgress(list, again).finished?.name).toBe('Captain Canada')
    expect(setTick(state(['pandaschool']), 'pandaschool', false)).toEqual(emptyState)
  })

  it('still finds a started movie when the last lesson is unknown', () => {
    expect(next(state(['pandaschool'], ''))).toMatchObject({ group: { id: 'panda-school' } })
  })
})

describe('ticks', () => {
  it('ticking remembers the lesson, unticking does not', () => {
    const on = setTick(emptyState, 'pandaschool', true)
    expect(on).toEqual(state(['pandaschool']))
    const off = setTick(state(['pandaschool', 'spidernew11']), 'pandaschool', false)
    expect(off).toEqual(state(['spidernew11']))
  })

  it('counts lessons and started movies', () => {
    const p = getProgress(list, state(['pandaschool', 'pandastairs', 'spidernew11']))
    expect(p).toMatchObject({ done: 3, total: 8, started: 2 })
    expect(progressText(p)).toBe('3 of 8 lessons watched. You started 2 of 4 movies and series.')
  })
})

describe('search', () => {
  it('shows everything, or one filter, when nothing is typed', () => {
    expect(find('')).toMatchObject({ found: 'all', text: '4 movies and series, 8 lessons.' })
    expect(find('  ', 'series')).toEqual({
      found: 'all',
      names: ['Café & the Pokémon'],
      text: '1 series, 1 lesson.',
    })
    expect(find('', 'movies').text).toBe('3 movies, 7 lessons.')
    expect(find('', 'marvel').names).toEqual(['Spider-Boy', 'Captain Canada'])
  })

  it.each(['spider boy', 'spider-boy', 'SPIDERBOY', 'spid'])('finds Spider-Boy for "%s"', (q) => {
    expect(find(q)).toMatchObject({ found: 'match', names: ['Spider-Boy'], text: '1 match, 2 lessons.' })
  })

  it.each(['cafe', 'pokemon', 'Pokémon', 'cafe and the pokemon', 'café & the'])('finds the café for "%s"', (q) => {
    expect(find(q).names).toEqual(['Café & the Pokémon'])
  })

  it('looks in the scenes and the words of the video title too, with names first', () => {
    expect(find('stairs').names).toEqual(['Panda School'])
    expect(find('panda school 2')).toMatchObject({ found: 'match', names: ['Panda School'] })
    expect(find('panda').names).toEqual(['Panda School', 'Café & the Pokémon'])
  })

  it('finds a whole family by its name', () => {
    expect(find('marvel')).toMatchObject({ found: 'match', names: ['Spider-Boy', 'Captain Canada'] })
  })

  it("never passes a close one off as a match: it says there's no such lesson", () => {
    expect(find('captain marvel')).toEqual({
      found: 'close',
      names: ['Spider-Boy', 'Captain Canada'],
      text: 'No “captain marvel” lesson found on RealLife’s YouTube channel. These are close:',
    })
  })

  it('small words are not close to anything', () => {
    expect(find('the lord and the rings')).toEqual({
      found: 'none',
      names: [],
      text: 'No “the lord and the rings” lesson found on RealLife’s YouTube channel.',
    })
  })

  it.each([
    ['pandaschool', 'Panda School'],
    ['pandasch', 'Panda School'],
    ['spi der boy', 'Spider-Boy'],
    ['captaincanada', 'Captain Canada'],
  ])('forgives a space that is missing or extra: "%s"', (q, name) => {
    expect(find(q)).toMatchObject({ found: 'match', names: [name] })
  })

  it('takes "movies" and "lessons" as extra words, not as part of the name', () => {
    expect(find('marvel movies')).toMatchObject({ found: 'match', names: ['Spider-Boy', 'Captain Canada'] })
    expect(find('panda school lessons').names).toEqual(['Panda School'])
    expect(find('captain marvel movie').found).toBe('close')
  })

  it('a search in other letters finds nothing, instead of showing the whole list', () => {
    expect(find('كونغ فو')).toEqual({
      found: 'none',
      names: [],
      text: 'No “كونغ فو” lesson found on RealLife’s YouTube channel.',
    })
  })

  it('says so when the filter hides what was typed', () => {
    expect(find('spider', 'series')).toEqual({
      found: 'elsewhere',
      names: ['Spider-Boy'],
      text: 'Nothing in Series for “spider”. In the whole list:',
    })
  })
})

describe('the words', () => {
  const g = group('panda-school')

  it('names a lesson by its scene, then its month, then its movie', () => {
    expect(g.lessons.map((l) => lessonName(g, l))).toEqual([
      'The First Lesson',
      'The Stairs',
      'Lesson from Oct 2023',
      'Panda School lesson',
    ])
  })

  it('says how long, when, how hard and what kind', () => {
    expect(g.lessons.map(lessonMeta)).toEqual(['20 min, Sep 2026', '45 min, Aug 2025, advanced', '15 min', '10 min'])
    expect(lessonMeta(group('captain-canada').lessons[0])).toBe('16 min, interview, not a scene')
  })

  it('tells two lessons with the same scene apart', () => {
    const s = group('spider-boy')
    expect(s.lessons.map((l) => tickLabel(s, l))).toEqual([
      'Spider-Boy, Homecoming, Dec 2026',
      'Spider-Boy, Homecoming, Feb 2020',
    ])
    expect(tickLabel(g, g.lessons[2])).toBe('Panda School, Lesson from Oct 2023')
  })

  it('sums up a group', () => {
    expect(groupMeta(g)).toBe('Movie, 1 h 30 min')
    expect(groupMeta(group('cafe-and-the-pokemon'))).toBe('Series, 18 min')
    expect(groupCount(g, 0)).toBe('4 lessons')
    expect(groupCount(g, 2)).toBe('2 of 4 watched')
    expect(groupCount(group('captain-canada'), 1)).toBe('Watched')
  })

  it('writes Next up', () => {
    const { next } = getProgress(list, state(['pandaschool']))
    expect(nextLines(next!)).toEqual(['The Stairs. 45 minutes.', 'Lesson 2 of 4.'])
  })
})

describe('saving', () => {
  it('drops ids and a last lesson that are not in the list', () => {
    const s = parseState({ watched: ['pandaschool', 'nope', 7], last: 'nope' }, list)
    expect(serializeState(s)).toEqual({ watched: ['pandaschool'], last: '' })
  })

  it.each([null, 'x', [], { entries: [{ id: 'a' }] }])('reads %j as nothing ticked', (v) => {
    expect(serializeState(parseState(v, list))).toEqual({ watched: [], last: '' })
  })

  it('puts the last lesson in the ticks file and reads it back', () => {
    const f = ticksFileOf(state(['pandaschool', 'spidernew11']), '2026-12-23')
    expect(f.name).toBe('english-log-ticks-2026-12-23.json')
    expect(readFileSettings(JSON.parse(f.text), list)).toEqual({ last: 'spidernew11' })
    expect(readFileSettings({ last: 'nope' }, list)).toEqual({ last: '' })
  })
})

describe('the home page card', () => {
  it("says what's next", () => {
    expect(englishSummary(state(['pandaschool']), list)).toEqual({
      next: 'Panda School, The Stairs',
      done: 1,
      total: 8,
    })
    expect(englishSummary(state(['pandaschool', 'pandastairs']), list).next).toBe('Panda School, lesson from Oct 2023')
    expect(englishSummary(state(panda.slice(0, 3)), list).next).toBe('Panda School lesson')
  })

  it('never says all done after one finished movie', () => {
    expect(englishSummary(state(['captaincan1']), list).next).toBe('Pick a movie or series')
  })

  it('has nothing next when every lesson is ticked', () => {
    const all = list.groups.flatMap((g) => g.lessons.map((l) => l.id))
    expect(englishSummary(state(all), list)).toEqual({ next: null, done: 8, total: 8 })
  })
})
