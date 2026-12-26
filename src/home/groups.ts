// The lists stand in groups on the home page: what I watch, what I learn, my training and my faith.

import type { ListId } from '../lists/registry'

export type GroupId = 'watching' | 'learning' | 'training' | 'faith'

export interface Group {
  id: GroupId
  name: string
  lists: ListId[]
}

export const GROUPS: Group[] = [
  { id: 'watching', name: 'Watching', lists: ['conan-pace', 'one-pace-log', 'marvel-pace'] },
  {
    id: 'learning',
    name: 'Learning',
    lists: ['english-log', 'bootdev-log', 'brilliant-log', 'deepstash-log', 'my-courses'],
  },
  { id: 'training', name: 'Training', lists: ['kholysthenics'] },
  { id: 'faith', name: 'Faith', lists: ['elnaharda', 'holy-bible'] },
]
