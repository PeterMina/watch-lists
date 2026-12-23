# Watch Lists

My watch lists in one place. Each list keeps my place, episode by episode: tick what I've watched, and it shows what's next.

![The home page: a card for each list, showing what's next and how far I am](docs/screenshots/home.jpg)

## The lists

- **One Pace Log**: every part of One Pace (a fan edit of the One Piece anime that cuts the filler and the slow bits), in order. It has 576 items, about 267 hours. The movies, TV specials and filler arcs are there too, as optional cards you can turn on.
- **Conan Pace**: the Black Organization story of Detective Conan, in order. It's moving here next.
- **Marvel Pace**: coming next.

![One Pace Log: the next part, a compass whose needle follows your progress, and a stop for every arc](docs/screenshots/one-pace-log.jpg)

## What it does

- **Next up** and a compass needle that moves as you tick. "Watched it" ticks the next part. "Show in list" opens its card.
- **No spoilers.** Titles of parts, movies and specials you haven't reached are hidden until you get there.
- **Optional extras.** Movies, TV specials and filler arcs have switches. Ticking them never changes "Next up".
- **Catch up fast.** "I've watched up to" ticks everything up to the part you pick.
- **Your ticks stay yours.** They're saved in your own browser (localStorage), with no account and no server. "Save my ticks to a file" and "Load ticks from a file" move them to another browser.
- **Links to one part.** `/one-pace-log#skypiea-05` opens that arc and scrolls to the part.
- Works on a phone.

<p>
  <img src="docs/screenshots/one-pace-log-arcs.jpg" alt="An opened arc card with ticked parts and the next part marked" width="62%">
  <img src="docs/screenshots/one-pace-log-phone.jpg" alt="One Pace Log on a phone" width="30%">
</p>

## How it's built

- **React 19 + TypeScript**, built with **Vite**, with **React Router** for the pages.
- The list logic is plain TypeScript with no React (`src/lists/one-pace/model.ts`, `progress.ts`, `text.ts`). It builds the list and works out your progress and every text on the page, so it can be tested on its own.
- `useStoredState` (`src/shared/storage.ts`) keeps state in localStorage and follows changes made in other tabs.
- Styles are plain CSS, scoped to each page, so every list keeps its own look.
- Deployed to **GitHub Pages** by a GitHub Actions workflow. `404.html` is a copy of `index.html`, so links straight to a page still work.

### Tests

Vitest and Testing Library, 79 tests:

- This site started as a single HTML file. `golden.json` is a snapshot taken from that old page in a real browser, for nine sets of ticks. The tests check that the new code gives the same ids, order, totals, texts and hidden titles for each one.
- Page tests draw the whole list and click through it: ticking, the switches, "I've watched up to", clearing, and saving and loading a ticks file.

```bash
npm install
npm run dev
```

```bash
npm test
```

Other scripts: `npm run build`, `npm run lint`, `npm run format`.

## Where the data comes from

- One Pace's part names, numbers and lengths are from One Pace's own watch page (21 December 2026). Only those facts are kept: no write-ups, pictures or video links.
- Arc places for the movies, TV specials and filler come from the [One Piece Wiki](https://onepiece.fandom.com/wiki/Story_Arcs). Each card says where its place comes from.

This is a personal project. It isn't connected to One Pace, Toei Animation, Shueisha or any streaming service, and it links to no videos.
