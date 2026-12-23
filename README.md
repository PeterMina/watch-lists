# Watch Lists

My watch lists in one place. Each list keeps my place, episode by episode: tick what I've watched, and it shows what's next.

![The home page: a card for each list, showing what's next and how far I am](docs/screenshots/home.jpg)

## The lists

- **One Pace Log**: every part of One Pace (a fan edit of the One Piece anime that cuts the filler and the slow bits), in order. It has 576 items, about 267 hours. The movies, TV specials and filler arcs are there too, as optional cards you can turn on.
- **Conan Pace**: the Black Organization story of Detective Conan, in order, without the filler. It has 348 episodes in 170 cases, plus 156 movies, OVAs, specials and spin-offs, each placed where it came out. Tags choose what shows: main story, Kaitou Kid, Heiji and Kazuha, fan favorites and more.
- **Marvel Pace**: coming next.

![One Pace Log: the next part, a compass whose needle follows your progress, and a stop for every arc](docs/screenshots/one-pace-log.jpg)

![Conan Pace: progress in a capsule, the tag buttons, and a stop for every arc](docs/screenshots/conan-pace.jpg)

## What it does

- **Next up** in both lists. It comes after the last thing you ticked, so a skipped movie never blocks you. In One Pace Log, a compass needle moves as you tick, "Watched it" ticks the next part and "Show in list" opens its card.
- **No spoilers** (One Pace Log). Titles of parts, movies and specials you haven't reached are hidden until you get there.
- **Optional extras** (One Pace Log). Movies, TV specials and filler arcs have switches. Ticking them never changes "Next up".
- **Tags** (Conan Pace). A case shows if any of its tags is on. "No movies" hides every extra, and Movies, OVAs, Specials and Spin-offs choose which kinds show.
- **Catch up fast** (One Pace Log). "I've watched up to" ticks everything up to the part you pick.
- **Your ticks stay yours.** They're saved in your own browser (localStorage), with no account and no server. "Save my ticks to a file" and "Load ticks from a file" move them to another browser.
- **Links to one part.** `/one-pace-log#skypiea-05` opens that arc and scrolls to the part, and `/conan-pace#arc-5` jumps to an arc.
- Works on a phone.

<p>
  <img src="docs/screenshots/one-pace-log-arcs.jpg" alt="An opened arc card with ticked parts and the next part marked" width="62%">
  <img src="docs/screenshots/one-pace-log-phone.jpg" alt="One Pace Log on a phone" width="30%">
</p>

## How it's built

- **React 19 + TypeScript**, built with **Vite**, with **React Router** for the pages.
- Each list's logic is plain TypeScript with no React (`model.ts`, `progress.ts` and `text.ts` in `src/lists/one-pace/` and `src/lists/conan/`). It builds the list and works out your progress and every text on the page, so it can be tested on its own.
- `useStoredState` (`src/shared/storage.ts`) keeps state in localStorage and follows changes made in other tabs.
- Styles are plain CSS, scoped to each page, so every list keeps its own look.
- A **GitHub Actions** workflow runs lint, the format check, the tests and the build on every push. It can also publish the site to **GitHub Pages** (off for now). `404.html` is a copy of `index.html`, so links straight to a page work there.

### Tests

Vitest and Testing Library, 122 tests:

- Both lists started as single HTML files. Each list's `golden.json` is a snapshot of its old page, taken in a real browser: nine sets of ticks for One Pace Log, and fifteen sets of ticks and tags for Conan Pace. The tests check that the new code gives the same order, totals, texts, hidden titles and Next up for each one.
- Page tests draw each whole list and click through it: ticking, the switches and tags, "I've watched up to", clearing, and saving and loading a ticks file (including one in the old page's format).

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
- Conan Pace's cases, movies and notes come from Detective Conan World, Anime Filler List, fan votes and the other sources listed on the page itself.

This is a personal project. It isn't connected to One Pace, Toei Animation, Shueisha, TMS Entertainment, Shogakukan or any streaming service, and it links to no videos.
