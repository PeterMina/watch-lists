// A small made-up list, so the tests don't change when lessons are added to the real one.

import { buildList, type RawList } from '../model'

export const raw: RawList = {
  checked: '2026-12-23',
  groups: [
    {
      id: 'panda-school',
      name: 'Panda School',
      kind: 'movie',
      lessons: [
        { id: 'pandaschool', minutes: 20, scene: 'The First Lesson', month: '2026-09', app: 'https://bit.ly/aaa' },
        { id: 'pandastairs', minutes: 45, scene: 'The Stairs', month: '2025-08', level: 'advanced', also: 'school 2' },
        { id: 'pandaplain1', minutes: 15, month: '2023-10' },
        { id: 'pandaplain2', minutes: 10 },
      ],
    },
    {
      id: 'spider-boy',
      name: 'Spider-Boy',
      kind: 'movie',
      tag: 'Marvel',
      lessons: [
        { id: 'spidernew11', minutes: 24, scene: 'Homecoming', month: '2026-12' },
        { id: 'spiderold11', minutes: 13, scene: 'Homecoming', month: '2020-02' },
      ],
    },
    {
      id: 'captain-canada',
      name: 'Captain Canada',
      kind: 'movie',
      tag: 'Marvel',
      lessons: [{ id: 'captaincan1', minutes: 16, scene: 'Chris', note: 'interview, not a scene' }],
    },
    {
      id: 'cafe-and-the-pokemon',
      name: 'Café & the Pokémon',
      kind: 'series',
      lessons: [{ id: 'cafelesson1', minutes: 18, scene: 'A Panda Walks In' }],
    },
  ],
}

export const list = buildList(raw)
export const group = (id: string) => list.groups.find((g) => g.id === id)!
