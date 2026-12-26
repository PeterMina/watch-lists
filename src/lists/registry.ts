// Every list on the site. The home page and the bar at the top of each list read this (see useLists.ts).

export type ListId =
  | 'conan-pace'
  | 'one-pace-log'
  | 'marvel-pace'
  | 'english-log'
  | 'bootdev-log'
  | 'brilliant-log'
  | 'deepstash-log'
  | 'my-courses'
  | 'kholysthenics'
  | 'elnaharda'
  | 'holy-bible'

export interface ListInfo {
  id: ListId
  name: string
  /** The name's language, when it isn't English */
  lang?: string
  /** route on this site, or null while the list is still being moved here */
  path: string | null
  /** Anyone else doesn't see that it's there: not on the home page or in the menu, and not at its address */
  onlyMe?: boolean
}

export const LISTS: ListInfo[] = [
  { id: 'conan-pace', name: 'Conan Pace', path: '/conan-pace' },
  { id: 'one-pace-log', name: 'One Pace Log', path: '/one-pace-log' },
  { id: 'marvel-pace', name: 'Marvel Pace', path: '/marvel-pace' },
  { id: 'english-log', name: 'English Log', path: '/english-log' },
  { id: 'bootdev-log', name: 'Boot.dev Log', path: '/bootdev-log' },
  { id: 'brilliant-log', name: 'Brilliant Log', path: '/brilliant-log' },
  { id: 'deepstash-log', name: 'Deepstash Log', path: '/deepstash-log' },
  { id: 'my-courses', name: 'My Courses', path: '/my-courses' },
  { id: 'kholysthenics', name: 'Kholysthenics', path: '/kholysthenics' },
  { id: 'elnaharda', name: 'النهاردة', lang: 'ar', path: '/elnaharda' },
  { id: 'holy-bible', name: 'الكتاب المقدس', lang: 'ar', path: '/holy-bible', onlyMe: true },
]
