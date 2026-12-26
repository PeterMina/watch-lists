// The lists stand in groups on the home page: what I watch, what I learn, my training and my faith.

import type { ListId } from '../lists/registry'

export type GroupId = 'watching' | 'learning' | 'training' | 'faith'

export interface Group {
  id: GroupId
  name: string
  lists: ListId[]
  /** What a tick today means here */
  did: string
}

export const GROUPS: Group[] = [
  { id: 'watching', name: 'Watching', lists: ['conan-pace', 'one-pace-log', 'marvel-pace'], did: 'Watched today' },
  {
    id: 'learning',
    name: 'Learning',
    lists: ['english-log', 'bootdev-log', 'brilliant-log', 'deepstash-log', 'my-courses'],
    did: 'Done today',
  },
  { id: 'training', name: 'Training', lists: ['kholysthenics'], did: 'Trained today' },
  { id: 'faith', name: 'Faith', lists: ['elnaharda', 'holy-bible'], did: 'Watched today' },
]
