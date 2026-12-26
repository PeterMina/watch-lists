// A project's story: its episodes, one for each big moment, and for a private project the card it has on the page.
// What comes from my account (or a file) is checked here before anything on the page uses it.

import { PICTURE_ID, STORY_ID } from './store'

export interface Episode {
  title: string
  /** As the story says it: "2 December 2026, evening" */
  when: string
  /** The day of its block: 2026-12-02 */
  day: string
  /** The text. Only storyText.tsx shows it, and only the tags it knows. */
  html: string
}

/** Every project has its own colours and letters, like the cards of the lists. */
const FONTS = {
  Figtree: 700,
  'Shippori Mincho B1': 800,
  'Alfa Slab One': 400,
  'Young Serif': 400,
  'Big Shoulders Display': 900,
  'Courier Prime': 700,
}
export type Font = keyof typeof FONTS

export interface Look {
  /** Its blocks, and the line over its story */
  color: string
  bg: string
  fg: string
  button: string
  buttonText: string
  font: Font
  /** The title, in px */
  size: number
  /** Which part of the picture shows: "50% 20%" */
  at: string
  /** "contain", or a width. Usually the picture fills its place. */
  fit?: string
  pictureBg?: string
  shape?: 'wide' | 'tall'
}

/** The card of a project only I see. It comes from my account: none of these are in this code. */
export interface PrivateCard extends Look {
  name: string
  what: string
  order: number
  /** The group it stands in, on the Projects page */
  group?: string
  /** One of the pictures in my account */
  picture: string
}

export interface Story {
  id: string
  card?: PrivateCard
  episodes: Episode[]
}

export const titleFont = (l: Look, size = `${l.size}px`) => `${FONTS[l.font]} ${size} '${l.font}'`

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const isColor = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
const isDay = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(`${v}T00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) // the 31st of February isn't a day
}
const matches = (form: RegExp) => (v: unknown) => typeof v === 'string' && form.test(v)
const orNothing = (check: (v: unknown) => boolean) => (v: unknown) => v === undefined || check(v)

/** What a card may hold. These go into the page's styles, so nothing else gets through. */
const CARD: Record<keyof PrivateCard, (v: unknown) => boolean> = {
  name: isText,
  what: isText,
  order: Number.isFinite,
  group: orNothing((v) => isText(v) && v.length <= 30),
  picture: matches(PICTURE_ID),
  color: isColor,
  bg: isColor,
  fg: isColor,
  button: isColor,
  buttonText: isColor,
  font: (v) => typeof v === 'string' && Object.hasOwn(FONTS, v),
  size: (v) => typeof v === 'number' && v >= 20 && v <= 60,
  at: matches(/^\d{1,3}% \d{1,3}%$/),
  fit: orNothing(matches(/^(contain|\d{1,3}%)$/)),
  pictureBg: orNothing(isColor),
  shape: orNothing((v) => v === 'wide' || v === 'tall'),
}

function parseCard(raw: unknown): PrivateCard | null {
  if (!raw || typeof raw !== 'object') return null
  const card = raw as Record<string, unknown>
  const keys = Object.keys(CARD) as (keyof PrivateCard)[]
  if (!keys.every((k) => CARD[k](card[k]))) return null
  return Object.fromEntries(
    keys.filter((k) => card[k] !== undefined).map((k) => [k, card[k]]),
  ) as unknown as PrivateCard
}

function parseEpisode(raw: unknown): Episode | null {
  if (!raw || typeof raw !== 'object') return null
  const { title, when, day, html } = raw as Record<string, unknown>
  return isText(title) && typeof when === 'string' && isDay(day) && isText(html) ? { title, when, day, html } : null
}

/** A story as it was stored, or null when something in it is broken. */
export function parseStory(id: unknown, raw: unknown): Story | null {
  if (typeof id !== 'string' || !STORY_ID.test(id) || !raw || typeof raw !== 'object') return null
  const { episodes, card } = raw as Record<string, unknown>
  if (!Array.isArray(episodes) || !episodes.length) return null
  const all = episodes.map(parseEpisode)
  const mine = card === undefined ? undefined : parseCard(card)
  if (mine === null || !all.every((e) => e !== null)) return null
  return mine ? { id, card: mine, episodes: all } : { id, episodes: all }
}

/** The ids of every picture a story needs. */
export function picturesOf({ card, episodes }: Story): string[] {
  const inText = episodes.flatMap((e) => [...e.html.matchAll(/data-picture="([0-9a-f]{32})"/g)].map((m) => m[1]))
  return [...new Set(card ? [card.picture, ...inText] : inText)]
}

export interface Block {
  /** The project */
  id: string
  /** Which of its episodes, from 1 */
  n: number
}
export interface Day {
  day: string
  blocks: Block[]
}
/** Days that stand next to each other, after a quiet time that's folded away */
export interface Stretch {
  /** How many days are folded before it. The first one has none. */
  quiet: number
  days: Day[]
}

/** This many empty days in a row are folded. Fewer keep their place. */
const FOLD = 3

/** A block for each episode, on the day it happened, from the first day to the last. */
export function skyline(projects: { id: string; days: string[] }[]): Stretch[] {
  const byDay = new Map<string, Block[]>()
  for (const { id, days } of projects)
    days.forEach((day, i) => byDay.set(day, [...(byDay.get(day) ?? []), { id, n: i + 1 }]))
  const taken = [...byDay.keys()].sort()
  const all: Stretch[] = []
  let empty: Day[] = []
  if (!taken.length) return all
  for (const d = new Date(`${taken[0]}T00:00Z`); ; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.toISOString().slice(0, 10)
    const blocks = byDay.get(day)
    if (!blocks) {
      empty.push({ day, blocks: [] })
      continue
    }
    if (!all.length || empty.length >= FOLD) all.push({ quiet: empty.length, days: [{ day, blocks }] })
    else all.at(-1)!.days.push(...empty, { day, blocks })
    empty = []
    if (day === taken.at(-1)) return all
  }
}

/** "2026-11-30" -> "30 November" */
export const dayName = (day: string) =>
  new Date(`${day}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })

/** "2026-11-30" -> "Nov" */
export const monthName = (day: string) => new Date(`${day}T12:00`).toLocaleDateString('en-US', { month: 'short' })
