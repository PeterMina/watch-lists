// The words on each arc card and row. Pure functions, no React.

import { formatMinutes, numberRange } from '../../shared/format'
import { ANIME_ONLY, EXTRA_NOTES } from './data/extras'
import { arcTotal, fillerName, isScreen, itemLabel, type Arc, type Item } from './model'

const hasLetters = (s: string | undefined) => /[A-Za-z]/.test(s ?? '')

/** The grey lines under an arc's name: what's in it, how long, where it comes from. */
export function arcMetaLines(a: Arc): string[] {
  const parts = a.items.filter((x) => x.kind === 'part').length
  const eps = a.items.filter((x) => x.kind === 'ep').length
  const films = a.items.filter((x) => x.kind === 'movie').length
  const tvs = a.items.filter((x) => x.kind === 'special').length
  const bits: string[] = []
  if (parts) bits.push(parts === 1 ? '1 part' : `${parts} parts`)
  if (films) bits.push(films === 1 ? '1 movie' : `${films} movies`)
  if (tvs) bits.push(tvs === 1 ? '1 TV special' : `${tvs} TV specials`)
  if (eps) bits.push(`${eps} anime episodes`)
  bits.push(formatMinutes(arcTotal(a), eps > 0))
  const lines = [bits.join(', ')]

  const src: string[] = []
  if (a.ch && !hasLetters(a.ch)) src.push(`Manga chapters ${numberRange(a.ch)}`)
  if (a.ep && !a.animeOnly && !a.extra) src.push(`anime episodes ${numberRange(a.ep)}`)
  if (src.length) lines.push(src.join(', '))

  if (a.filler) lines.push('Optional: made for the anime, not in the manga or One Pace')
  if (a.movies) {
    const what =
      films && tvs
        ? 'films and TV specials'
        : films
          ? films === 1
            ? 'film'
            : 'films'
          : tvs === 1
            ? 'TV special'
            : 'TV specials'
    lines.push(`Optional: the normal ${what}, not One Pace`)
  }
  return lines
}

/** Notes at the top of an opened arc card. */
export function arcNotes(a: Arc): string[] {
  const notes: string[] = []
  if (a.animeOnly) notes.push(ANIME_ONLY.note)
  if (EXTRA_NOTES[a.slug]) notes.push(EXTRA_NOTES[a.slug])
  if (a.filler && a.note) notes.push(a.note)
  const v = a.v
  if (v && v.dub) {
    notes.push(
      v.dub === v.n
        ? v.n === 1
          ? 'One Pace also has it in an English dub.'
          : 'One Pace also has every part of this arc in an English dub.'
        : `One Pace also has ${v.dub} of these ${v.n} parts in an English dub.`,
    )
  }
  if (v && v.extended) {
    notes.push(
      v.extended === 1
        ? 'One part also comes as a longer extended cut (marked below).'
        : `${v.extended} parts also come as a longer extended cut (marked below).`,
    )
  }
  if (v && v.g8)
    notes.push('One part also comes in a second version that One Pace calls the G-8 version (marked below).')
  return notes
}

/** The heading and text of the box of anime episodes on a card. */
export function episodeBoxText(a: Arc): { heading: string; text: string | null } {
  if (a.filler)
    return {
      heading: `Anime episodes ${a.from} to ${a.to}`,
      text: 'Tick the ones you watch. They don\'t change "Next up".',
    }
  if (a.gap) {
    return {
      heading: `Parts ${a.gap.parts} aren't out yet`,
      text: `Watch the normal anime episodes ${a.gap.from} to ${a.gap.to} instead (manga chapters ${a.gap.ch}).`,
    }
  }
  return { heading: `Anime episodes ${ANIME_ONLY.from} to ${ANIME_ONLY.to}`, text: null }
}

/** The big number (or word) at the left of a card. Movie cards show an icon instead. */
export const arcNumText = (a: Arc): string => (a.movies ? '' : a.filler ? 'Filler' : a.extra ? 'Extra' : String(a.num))

/** The arc's name in its heading (a filler arc's real name can be hidden, see isFillerNameShown). */
export const arcHeading = (a: Arc): string => (a.filler ? fillerName(a) : a.title)

/** The small round stop for the arc in the strip at the top. */
export const stopText = (a: Arc): string =>
  a.filler ? 'F' : a.movies ? (a.hasMovie ? 'M' : 'TV') : a.extra ? '+' : String(a.num)
export const stopTitle = (a: Arc): string => (a.filler ? fillerName(a) : a.title)
export function stopLabel(a: Arc, w: number, t: number): string {
  if (a.filler) return `${fillerName(a)}, ${w} of ${t} watched`
  if (a.movies) return `${a.title}, ${w} of ${t} watched`
  return `${a.extra ? 'Extra' : `Arc ${a.num}`}: ${a.title}, ${w} of ${t} watched`
}

/** The small grey lines on a row: manga chapters, anime episodes, or a movie's year and note. */
export function rowMeta(it: Item): string[] {
  const lines: string[] = []
  const m: string[] = []
  if (it.ch && !hasLetters(it.ch)) m.push(`Ch. ${numberRange(it.ch)}`)
  if (it.ep && !hasLetters(it.ep)) m.push(`ep. ${numberRange(it.ep)}`)
  if (m.length) lines.push(m.join(', '))
  if (isScreen(it)) lines.push(`${it.kind === 'movie' ? 'Movie' : 'TV special'} from ${it.year}. ${it.note}`)
  return lines
}

/** Little labels after a row's title. */
export function rowTags(it: Item): string[] {
  const tags: string[] = []
  if (it.special && !it.arc.extra) tags.push('Special')
  if (it.extended) tags.push('Extended cut too')
  if (it.g8) tags.push('G-8 version too')
  return tags
}

/** The number at the left of a row. */
export const rowNumber = (it: Item): string => (isScreen(it) ? String(it.n) : it.arc.extra ? '' : String(it.n))

/** What a screen reader says for a tick button. */
export function tickLabel(it: Item): string {
  if (it.kind === 'ep') return `${it.arc.filler ? 'Filler' : it.arc.title}, episode ${it.n}: watched`
  return isScreen(it) ? `${itemLabel(it)}: watched` : `${it.arc.title}, ${itemLabel(it)}: watched`
}

/** An arc's name in the "I've watched up to" menu. */
export const upToArcLabel = (a: Arc): string => (a.extra ? 'Extra: ' : `${a.num}. `) + a.title
