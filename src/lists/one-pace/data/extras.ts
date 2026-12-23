// Everything One Pace's own list doesn't have: the parts it hasn't made yet, the arc after its last one,
// and the optional movies, TV specials and filler arcs. Kept apart from the dated JSON so a refresh keeps them.

export interface Gap {
  /** One Pace part numbers that aren't out yet, as words: "64 to 86" */
  parts: string
  /** first and last anime episode to watch instead */
  from: number
  to: number
  /** manga chapters those episodes cover, as words */
  ch: string
}

export interface Film {
  kind: 'movie' | 'special'
  n: number
  title: string
  year: number
  /** length in minutes */
  min: number
  /** slug of the One Pace arc it comes after ("elbaph" = after the last arc) */
  after: string
  note: string
}

export interface FillerArc {
  title: string
  from: number
  to: number
  /** slug of the One Pace arc it comes after */
  after: string
  /** true: after that spot's movies and specials, not before them */
  late?: boolean
  note: string
}

// Parts One Pace hasn't made yet: watch these anime episodes instead (One Pace's own note on each arc, read 21 Dec 2026;
// Egghead's last episode is 1155: One Pace's Egghead covers 1086-1155 and the wiki has Elbaph starting with 1156).
export const GAPS: Record<string, Gap> = {
  wano: { parts: '64 to 86', from: 1037, to: 1085, ch: '1015 to 1057' },
  egghead: { parts: '24 to 38', from: 1133, to: 1155, ch: '1099 to 1126' },
}
// Not in One Pace at all yet (One Piece Wiki: Elbaph starts April 5, 2026 with episode 1156; pages go up to 1180).
export const ANIME_ONLY = {
  slug: 'elbaph',
  title: 'Elbaph',
  from: 1156,
  to: 1180,
  note: 'No One Pace parts yet. These are the normal anime episodes, shown from April to September 2026.',
}
export const EP_MIN = 24
export const PLACE_AFTER: Record<string, string> = { 'one-piece-fan-letter': 'return-to-sabaody' }
export const EXTRA_NOTES: Record<string, string> = {
  'one-piece-fan-letter':
    "A one-episode special. It's set at the time of Return to Sabaody, so it comes right after it.",
  'warship-island-01-april-fools-2025': "One Pace's April Fools' joke from 2025. Skip it if you like.",
}
// Movies and TV specials (One Piece Wiki, read 21 Dec 2026: "One Piece Movies", "Story Arcs" (its TV specials list),
// and each one's own page). after = the One Pace arc it comes after ("elbaph" = after the last arc).
// Movies: the place is from the film's wiki page for 1, 2, 4, 5, 7, 9, 10, 13, 14, 15; from its lead-in TV episodes
// for 12 (Z's Ambition Arc sits between Fish-Man Island and Punk Hazard); my choice for 3 (the wiki says no spot really
// fits), 6 and 11 (no place given) and 8 (a retelling of Alabasta).
// TV specials (numbered as in the wiki's list; 14 is One Piece Fan Letter, already in One Pace's list): the wiki gives
// one place for 3, 5, 6, 7, 8, 10, 11, 15; two places for 1 and 2 (I chose one); none for 4 (fits nowhere: at the end)
// and 9, 12, 13 (retellings: after the arcs they retell). Lengths of the specials are from MyAnimeList (the wiki has none).
// Order inside a spot: story order where the wiki gives one, else the order they came out.
// Notes name only arcs, never what happens (no spoilers). Kept here, not in the dated JSON, so a refresh keeps them.
// Movie 16 is due Aug 2027 and 17 in 2029: add them when they're out (don't show 16's title before then).
export const FILMS: Film[] = [
  {
    kind: 'special',
    n: 1,
    title: "Luffy Falls! Adventure in the Uncharted Ocean's Navel",
    year: 2000,
    min: 49,
    after: 'arlong-park',
    note: "The wiki says it's set after Arlong Park or after Loguetown. I put it after Arlong Park.",
  },
  {
    kind: 'movie',
    n: 1,
    title: 'One Piece: The Movie',
    year: 2000,
    min: 50,
    after: 'gaimon',
    note: 'The One Piece Wiki says it fits between Syrup Village and Baratie.',
  },
  {
    kind: 'movie',
    n: 2,
    title: 'Clockwork Island Adventure',
    year: 2001,
    min: 55,
    after: 'loguetown',
    note: 'The wiki says it fits, roughly, between Loguetown and Reverse Mountain.',
  },
  {
    kind: 'special',
    n: 12,
    title: "Episode of East Blue: Luffy and His Four Crewmates' Great Adventure",
    year: 2017,
    min: 106,
    after: 'loguetown',
    note: 'It retells the East Blue arcs, so you can skip it. One Pace already uses some of it in Romance Dawn.',
  },
  {
    kind: 'movie',
    n: 3,
    title: "Chopper's Kingdom on the Island of Strange Animals",
    year: 2002,
    min: 56,
    after: 'alabasta',
    note: 'The wiki says no spot in the story really fits. I put it after Alabasta, the closest one.',
  },
  {
    kind: 'movie',
    n: 4,
    title: 'Dead End Adventure',
    year: 2003,
    min: 95,
    after: 'alabasta',
    note: "The wiki says it's set between Alabasta and Jaya.",
  },
  {
    kind: 'movie',
    n: 8,
    title: 'Episode of Arabasta: The Desert Princess and the Pirates',
    year: 2007,
    min: 90,
    after: 'alabasta',
    note: 'It retells the Alabasta arc in one film, so you can skip it. I put it here, right after that arc.',
  },
  {
    kind: 'movie',
    n: 5,
    title: 'The Cursed Holy Sword',
    year: 2004,
    min: 95,
    after: 'skypiea',
    note: "The wiki says it's most likely set after Skypiea.",
  },
  {
    kind: 'special',
    n: 13,
    title: 'Episode of Sky Island',
    year: 2018,
    min: 105,
    after: 'skypiea',
    note: 'It retells Jaya and Skypiea, so you can skip it.',
  },
  {
    kind: 'special',
    n: 2,
    title: "Open Upon the Great Sea! A Father's Huge, HUGE Dream!",
    year: 2003,
    min: 46,
    after: 'long-ring-long-land',
    note: 'The wiki gives two possible places. I chose the one after Long Ring Long Land.',
  },
  {
    kind: 'special',
    n: 3,
    title: 'Protect! The Last Great Performance',
    year: 2003,
    min: 45,
    after: 'long-ring-long-land',
    note: "The wiki says it's set between Long Ring Long Land and Water 7.",
  },
  {
    kind: 'movie',
    n: 6,
    title: 'Baron Omatsuri and the Secret Island',
    year: 2005,
    min: 91,
    after: 'long-ring-long-land',
    note: 'The wiki gives it no place. I put it between Movie 5 and Movie 7.',
  },
  {
    kind: 'movie',
    n: 7,
    title: 'The Giant Mechanical Soldier of Karakuri Castle',
    year: 2006,
    min: 94,
    after: 'long-ring-long-land',
    note: "The wiki says it's set before Water 7.",
  },
  {
    kind: 'movie',
    n: 9,
    title: 'Episode of Chopper Plus: Bloom in Winter, Miracle Sakura',
    year: 2008,
    min: 113,
    after: 'post-enies-lobby',
    note: 'A "what if" retelling of Drum Island. The wiki places it after Enies Lobby.',
  },
  {
    kind: 'movie',
    n: 10,
    title: 'One Piece Film: Strong World',
    year: 2009,
    min: 115,
    after: 'thriller-bark',
    note: "The wiki says it's set between Thriller Bark and Sabaody Archipelago.",
  },
  {
    kind: 'movie',
    n: 11,
    title: 'One Piece 3D: Straw Hat Chase',
    year: 2011,
    min: 30,
    after: 'thriller-bark',
    note: 'A short 3D film. The wiki gives no exact place, so I put it next to Movie 10.',
  },
  {
    kind: 'special',
    n: 8,
    title: '3D2Y',
    year: 2014,
    min: 107,
    after: 'post-war',
    note: "The wiki says it's set between Post-War and Return to Sabaody.",
  },
  {
    kind: 'special',
    n: 5,
    title: 'Episode of Nami: Tears of a Navigator and the Bonds of Friends',
    year: 2012,
    min: 106,
    after: 'return-to-sabaody',
    note: "It retells Arlong Park, but the wiki says it's told as a memory on the way to Fishman Island, so it comes here.",
  },
  {
    kind: 'special',
    n: 7,
    title: 'Episode of Merry: The Tale of One More Friend',
    year: 2013,
    min: 106,
    after: 'fishman-island',
    note: 'Mostly a retelling of earlier arcs. The wiki says it seems to be set just before Movie 12.',
  },
  {
    kind: 'movie',
    n: 12,
    title: 'One Piece Film: Z',
    year: 2012,
    min: 107,
    after: 'fishman-island',
    note: "The wiki gives no exact place. Its lead-in TV episodes come between Fishman Island and Punk Hazard, so it's here.",
  },
  {
    kind: 'special',
    n: 6,
    title: 'Episode of Luffy: Adventure on Hand Island',
    year: 2012,
    min: 102,
    after: 'fishman-island',
    note: 'The wiki says it can be set after Movie 12 and before Punk Hazard.',
  },
  {
    kind: 'special',
    n: 10,
    title: 'Adventure of Nebulandia',
    year: 2015,
    min: 106,
    after: 'fishman-island',
    note: 'The wiki says it can be set after Movie 12 and before Punk Hazard.',
  },
  {
    kind: 'special',
    n: 9,
    title: 'Episode of Sabo: Bond of Three Brothers - A Miraculous Reunion and an Inherited Will',
    year: 2015,
    min: 106,
    after: 'dressrosa',
    note: 'It retells part of Dressrosa from another point of view, so it comes after that arc. One Pace already uses a bit of it in Post-War.',
  },
  {
    kind: 'special',
    n: 11,
    title: 'Heart of Gold',
    year: 2016,
    min: 104,
    after: 'dressrosa',
    note: "The wiki says it's set just before Movie 13.",
  },
  {
    kind: 'movie',
    n: 13,
    title: 'One Piece Film: Gold',
    year: 2016,
    min: 119,
    after: 'dressrosa',
    note: "The wiki says it's set between Dressrosa and Zou.",
  },
  {
    kind: 'movie',
    n: 14,
    title: 'One Piece: Stampede',
    year: 2019,
    min: 101,
    after: 'reverie',
    note: "The wiki says it's set after Reverie (the wiki calls that arc Levely).",
  },
  {
    kind: 'movie',
    n: 15,
    title: 'One Piece Film: Red',
    year: 2022,
    min: 115,
    after: 'wano',
    note: "The wiki says it's most likely set after Wano.",
  },
  {
    kind: 'special',
    n: 15,
    title: 'One Piece Heroines',
    year: 2026,
    min: 23,
    after: 'wano',
    note: "The wiki says it's set between Wano and Egghead.",
  },
  {
    kind: 'special',
    n: 4,
    title: 'End-Of-Year Special Project! The Detective Memoirs of Chief Straw Hat Luffy',
    year: 2005,
    min: 42,
    after: 'elbaph',
    note: "Not part of the story: the crew in an old-Japan detective tale. The wiki says it fits nowhere, so it's at the end. Watch it any time.",
  },
]
// Filler arcs: made for the anime, not in the manga, so One Pace leaves them out. They are OPTIONAL here: hidden until
// "Show filler" is on, never "Next up", and not in the main count or total time. (One Piece Wiki, read 21 Dec 2026:
// "Story Arcs" (its anime-only arcs list) and each arc's page for episodes and place.) after = the One Pace arc it
// follows; late = after that spot's movies and specials (Ocean's Dream: the wiki sets TV special 2 before it).
// Cidre Guild and Uta's Past: the wiki has them only "during Wano" (shown mid-Wano); I put each right before the movie
// it leads into. Notes name only arcs and movie numbers. Single filler episodes outside these arcs aren't listed.
export const FILLER: FillerArc[] = [
  {
    title: 'Warship Island',
    from: 54,
    to: 61,
    after: 'loguetown',
    note: 'The wiki puts it between Loguetown and Reverse Mountain.',
  },
  {
    title: 'Post-Arabasta',
    from: 131,
    to: 135,
    after: 'alabasta',
    note: 'The wiki puts it between Alabasta and Jaya.',
  },
  { title: 'Goat Island', from: 136, to: 138, after: 'alabasta', note: 'The wiki puts it between Alabasta and Jaya.' },
  {
    title: 'Ruluka Island',
    from: 139,
    to: 143,
    after: 'alabasta',
    note: 'The wiki puts it between Alabasta and Jaya.',
  },
  {
    title: 'G-8',
    from: 196,
    to: 206,
    after: 'skypiea',
    note: 'The wiki puts it between Skypiea and Long Ring Long Land. One Pace also offers a "G-8 version" of one Skypiea part.',
  },
  {
    title: "Ocean's Dream",
    from: 220,
    to: 224,
    after: 'long-ring-long-land',
    late: true,
    note: 'The wiki puts it after Long Ring Long Land.',
  },
  {
    title: "Foxy's Return",
    from: 225,
    to: 228,
    after: 'long-ring-long-land',
    late: true,
    note: 'The wiki puts it between Long Ring Long Land and Water 7.',
  },
  {
    title: 'Ice Hunter',
    from: 326,
    to: 335,
    after: 'post-enies-lobby',
    note: 'The wiki puts it between Post-Enies Lobby and Thriller Bark.',
  },
  {
    title: 'Spa Island',
    from: 382,
    to: 384,
    after: 'thriller-bark',
    note: 'The wiki puts it between Thriller Bark and Sabaody Archipelago.',
  },
  {
    title: 'Little East Blue',
    from: 426,
    to: 429,
    after: 'thriller-bark',
    note: "The wiki says it's probably set after Thriller Bark. It leads into Movie 10.",
  },
  {
    title: "Z's Ambition",
    from: 575,
    to: 578,
    after: 'fishman-island',
    note: 'The wiki puts it between Fishman Island and Punk Hazard. It leads into Movie 12.',
  },
  {
    title: 'Caesar Retrieval',
    from: 626,
    to: 628,
    after: 'punk-hazard',
    note: 'The wiki puts it between Punk Hazard and Dressrosa.',
  },
  {
    title: 'Silver Mine',
    from: 747,
    to: 750,
    after: 'dressrosa',
    note: 'The wiki puts it between Dressrosa and Zou. It leads into Movie 13.',
  },
  {
    title: 'Marine Rookie',
    from: 780,
    to: 782,
    after: 'zou',
    note: 'The wiki puts it between Zou and Whole Cake Island.',
  },
  {
    title: 'Cidre Guild',
    from: 895,
    to: 896,
    after: 'reverie',
    note: 'It was shown in the middle of Wano and leads into Movie 14, so I put it right before Movie 14.',
  },
  {
    title: "Uta's Past",
    from: 1029,
    to: 1030,
    after: 'wano',
    note: 'It was shown in the middle of Wano and leads into Movie 15, so I put it right before Movie 15.',
  },
]
