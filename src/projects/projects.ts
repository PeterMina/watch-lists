// The projects everyone can see. The others, and every story, come from my account when I'm signed in.

import towerPhoto from '../lists/conan/photos/tokyo-tower.webp'
import shipPhoto from '../lists/one-pace/photos/ship.webp'
import type { Look } from './model'
import githubPicture from './pictures/github.webp'
import kholysthenicsPicture from './pictures/kholysthenics.webp'
import sitePicture from './pictures/site.webp'
import stepupPicture from './pictures/stepup.webp'
import volleyballPicture from './pictures/volleyball.webp'
import youtubePicture from './pictures/youtube.webp'

export interface OpenProject extends Look {
  id: string
  name: string
  /** The group it stands in. The groups come in the order of the projects. */
  group: string
  what: string
  picture: string
  /** A page of this site, or the address of another one */
  link: { text: string; to: string }
  /** How many steps I took on each day. Everyone sees the blocks; what each step was is in the story. */
  steps: Record<string, number>
}

export const OPEN_PROJECTS: OpenProject[] = [
  {
    id: 'site',
    name: "What I'm watching and learning",
    group: 'This site',
    what: 'This site. Ten lists in one place. My ticks follow me to every device, and it opens with no internet.',
    color: '#f0a11d',
    bg: '#1b2230',
    fg: '#ffffff',
    button: '#f0a11d',
    buttonText: '#1b2230',
    font: 'Figtree',
    size: 38,
    picture: sitePicture,
    at: '0% 40%',
    shape: 'wide',
    link: { text: 'See the code', to: 'https://github.com/PeterMina/watch-lists' },
    steps: { '2026-12-23': 12, '2026-12-24': 6, '2026-12-25': 5, '2026-12-26': 3 },
  },
  {
    id: 'conan',
    name: 'Conan Pace',
    group: 'This site',
    what: 'The Black Organization story of Detective Conan, in order: 348 episodes to tick.',
    color: '#22397a',
    bg: '#162447',
    fg: '#ffffff',
    button: '#ffffff',
    buttonText: '#162447',
    font: 'Shippori Mincho B1',
    size: 40,
    picture: towerPhoto,
    at: '50% 62%',
    link: { text: 'Open Conan Pace', to: '/conan-pace' },
    steps: { '2026-12-13': 12, '2026-12-14': 3, '2026-12-17': 3, '2026-12-23': 2 },
  },
  {
    id: 'onepace',
    name: 'One Pace Log',
    group: 'This site',
    what: 'Every One Pace part of One Piece, with a compass that turns as I go.',
    color: '#1d8577',
    bg: '#d9ece6',
    fg: '#0d3640',
    button: '#0d3640',
    buttonText: '#ffffff',
    font: 'Alfa Slab One',
    size: 34,
    picture: shipPhoto,
    at: '50% 60%',
    link: { text: 'Open One Pace Log', to: '/one-pace-log' },
    steps: { '2026-12-21': 6, '2026-12-23': 1 },
  },
  {
    id: 'volleyball',
    name: 'Volleyball AI',
    group: 'Sport and games',
    what: 'An AI that finds the rallies and jumps in my volleyball videos and cuts the highlights.',
    color: '#e8622c',
    bg: '#10182b',
    fg: '#ffffff',
    button: '#c6e833',
    buttonText: '#10182b',
    font: 'Figtree',
    size: 38,
    picture: volleyballPicture,
    at: '45% 50%',
    shape: 'wide',
    link: { text: 'See the project', to: 'https://petermina.github.io/projects/volleyball-ai/' },
    steps: { '2026-09-29': 2, '2026-10-06': 7, '2026-10-07': 1 },
  },
  {
    id: 'stepup',
    name: 'StepUp to ChessUp',
    group: 'Sport and games',
    what: 'Coaching lights for a normal chess board, from a webcam and a laptop.',
    color: '#8a5a2b',
    bg: '#f0dab5',
    fg: '#33241a',
    button: '#33241a',
    buttonText: '#ffffff',
    font: 'Young Serif',
    size: 34,
    picture: stepupPicture,
    at: '50% 50%',
    link: { text: 'See the project', to: 'https://petermina.github.io/projects/stepup/' },
    steps: { '2026-10-07': 10 },
  },
  {
    id: 'kholysthenics',
    name: 'Kholysthenics',
    group: 'Sport and games',
    what: 'Five months of workouts rescued from a phone and turned into a coach.',
    color: '#6b7480',
    bg: '#1c2229',
    fg: '#f4f3ee',
    button: '#f4f3ee',
    buttonText: '#14181d',
    font: 'Big Shoulders Display',
    size: 44,
    picture: kholysthenicsPicture,
    at: '50% 50%',
    link: { text: 'Open Kholysthenics', to: '/kholysthenics' },
    steps: { '2026-10-11': 4, '2026-10-12': 3, '2026-10-22': 2 },
  },
  {
    id: 'youtube',
    name: 'Peter Mina, the channel',
    group: 'My name online',
    what: 'Jack of all trades, master of some: the name, the logo and the look of my YouTube channel.',
    color: '#a9cf12',
    bg: '#14171c',
    fg: '#ffffff',
    button: '#d3f536',
    buttonText: '#14171c',
    font: 'Figtree',
    size: 34,
    picture: youtubePicture,
    at: '50% 50%',
    link: { text: 'Open the channel', to: 'https://youtube.com/@thepetermina' },
    steps: { '2026-11-30': 3, '2026-12-07': 7, '2026-12-08': 2, '2026-12-23': 2 },
  },
  {
    id: 'github',
    name: 'My GitHub profile',
    group: 'My name online',
    what: 'My last 12 months as a skyline. A small robot draws it again every night.',
    color: '#2f7fd1',
    bg: '#e9eef6',
    fg: '#14243c',
    button: '#2f6fb8',
    buttonText: '#ffffff',
    font: 'Figtree',
    size: 34,
    picture: githubPicture,
    at: '50% 50%',
    fit: 'contain',
    pictureBg: '#0d1117',
    link: { text: 'Open the profile', to: 'https://github.com/PeterMina' },
    steps: { '2026-12-07': 10 },
  },
]

export const isOpen = (id: string) => OPEN_PROJECTS.some((p) => p.id === id)
