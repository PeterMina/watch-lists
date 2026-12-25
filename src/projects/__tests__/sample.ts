// Made-up projects and stories. The real ones are private: they're only in my account.

import type { PrivateCard, Story } from '../model'
import type { Picture } from '../store'
import { toStore } from '../storyFile'

export const pictureId = (n: number) => n.toString(16).padStart(32, '0')
export const webp = (...bytes: number[]): Picture => ({ type: 'image/webp', bytes: Uint8Array.from(bytes) })

export const shedCard: PrivateCard = {
  name: 'The garden shed',
  what: 'A shed for the bikes, one plank at a time.',
  order: 1,
  color: '#5d7a3a',
  bg: '#33451f',
  fg: '#ffffff',
  button: '#f4f0e0',
  buttonText: '#33451f',
  font: 'Young Serif',
  size: 32,
  at: '50% 20%',
  picture: pictureId(1),
}

export const shed: Story = {
  id: 'shed',
  card: shedCard,
  episodes: [
    {
      title: 'Four posts in the mud',
      when: '2 December 2026',
      day: '2026-12-02',
      html: `<p>It rained all day.</p><figure><img data-picture="${pictureId(2)}" alt="Four posts" width="800" height="600"><figcaption>Not straight yet.</figcaption></figure>`,
    },
    {
      title: 'A roof that leaks',
      when: '5 December 2026',
      day: '2026-12-05',
      html: `<blockquote><p class="who">I said</p><p>“It is only a small hole.”</p></blockquote><img data-picture="${pictureId(3)}" alt="The hole">`,
    },
  ],
}

/** The story of a project everyone can see: it has no card of its own. */
export const site: Story = {
  id: 'site',
  episodes: [
    { title: 'A made-up first day', when: '1 December 2026', day: '2026-12-01', html: '<p>Nothing works yet.</p>' },
    { title: 'A made-up second day', when: '2 December 2026', day: '2026-12-02', html: '<p>Now it does.</p>' },
    {
      title: 'A made-up third day',
      when: '2 December 2026, evening',
      day: '2026-12-02',
      html: `<p>A picture.</p><img data-picture="${pictureId(4)}" alt="It works">`,
    },
  ],
}

export const dataOf = toStore

const base64 = (p: Picture) => btoa(String.fromCharCode(...p.bytes))
/** A stories file, as the tool on my computer makes it. */
export const fileText = (stories: Story[], pictures: Record<string, Picture>) =>
  JSON.stringify({
    app: 'watch-lists',
    kind: 'stories',
    version: 1,
    stories,
    pictures: Object.fromEntries(Object.entries(pictures).map(([id, p]) => [id, { type: p.type, data: base64(p) }])),
  })

export const allPictures = Object.fromEntries([1, 2, 3, 4].map((n) => [pictureId(n), webp(n, n, n)]))
