# Watch Lists

My watch lists in one place. Each list keeps my place, episode by episode: tick what I've watched, and it shows what's next.

**Live site: https://petermina.github.io/watch-lists/**

![The home page: a card for each list, showing what's next and how far I am](docs/screenshots/home.jpg)

## The lists

- **One Pace Log**: every part of One Pace (a fan edit of the One Piece anime that cuts the filler and the slow bits), in order. It has 576 items, about 267 hours. The movies, TV specials and filler arcs are there too, as optional cards you can turn on.
- **Conan Pace**: the Black Organization story of Detective Conan, in order, without the filler. It has 348 episodes in 170 cases, plus 156 movies, OVAs, specials and spin-offs, each placed where it came out. Tags choose what shows: main story, Kaitou Kid, Heiji and Kazuha, fan favorites and more.
- **Marvel Pace**: every Marvel Studios movie and live-action show, in release order or in Marvel's own story order. It has 134 titles. Switches add the animated shows, the short films and specials, the Marvel TV and Netflix shows, the Fox X-Men movies and Sony's Spider-Man movies. Titles that aren't out yet show with their date, without a tick box.
- **English Log**: RealLife English's lessons, grouped by the movie or series they use. It has 444 lessons from 217 movies and series, so I can pick one, like Kung Fu Panda, and watch all its lessons. It looks like a cinema: a lit sign says what's next, and every movie, series and lesson has its own cover from YouTube. Each lesson links to RealLife's own video on YouTube, and to their app when they give a link.

![One Pace Log: a sailing ship at sunset, the next part, and a compass whose needle follows your progress](docs/screenshots/one-pace-log.jpg)

![Conan Pace: Tokyo Tower at night, progress in a capsule, and the tag buttons](docs/screenshots/conan-pace.jpg)

![Marvel Pace: New York cut into comic panels, progress, Next up, and a dot for every title](docs/screenshots/marvel-pace.jpg)

## What it does

- **Next up** in every list. In One Pace Log, Conan Pace and Marvel Pace it comes after the last thing you ticked, so a skipped movie never blocks you. In English Log it's the first lesson you haven't ticked of the movie or series you're on. In One Pace Log, a compass needle moves as you tick, "Watched it" ticks the next part and "Show in list" opens its card.
- **No spoilers** (One Pace Log). Titles of parts, movies and specials you haven't reached are hidden until you get there.
- **Optional extras** (One Pace Log). Movies, TV specials and filler arcs have switches. Ticking them never changes "Next up".
- **Tags** (Conan Pace). A case shows if any of its tags is on. "No movies" hides every extra, and Movies, OVAs, Specials and Spin-offs choose which kinds show.
- **Two orders** (Marvel Pace). Release order groups the titles by phase. Story order follows Marvel's official timeline, and the titles it leaves out come last.
- **Switches** (Marvel Pace). Each group of titles has a switch, and "Turn all on" shows everything that's out.
- **Watching now, and Watched** (English Log). A movie or series I start goes to the top, with how far I am and which lesson is next. When every lesson is ticked it becomes a cinema ticket in the Watched tab. One I finish while it's open stays there until I close it, so a wrong tick is easy to undo.
- **Search and filters** (English Log). Type a movie, a series or a word from a lesson, or pick Movies, Series, Marvel or Disney. When there's no lesson for what you typed, it says so and shows the close ones. Next up stays with the movie or series you ticked last until it's finished.
- **Catch up fast** (One Pace Log). "I've watched up to" ticks everything up to the part you pick.
- **Your ticks stay yours.** They're saved in your own browser (localStorage), and the site works fully without an account. "Save my ticks to a file" and "Load ticks from a file" move them to another browser.
- **My ticks on every device.** I can sign in with Google to keep my own ticks the same on my phone and my laptop (Firebase Authentication and Cloud Firestore). The security rules let only my account read or write them, and the Firebase code loads only when someone signs in.
- **Links to one part.** `/one-pace-log#skypiea-05` opens that arc and scrolls to the part, `/conan-pace#arc-5` jumps to an arc, and `/marvel-pace#phase-3` jumps to a phase.
- Works on a phone.

<p>
  <img src="docs/screenshots/one-pace-log-arcs.jpg" alt="An opened arc card with ticked parts and the next part marked" width="62%">
  <img src="docs/screenshots/one-pace-log-phone.jpg" alt="One Pace Log on a phone" width="30%">
</p>

<p>
  <img src="docs/screenshots/marvel-pace-list.jpg" alt="Marvel Pace: Phase One, with three movies ticked and Thor marked Next up" width="62%">
  <img src="docs/screenshots/marvel-pace-phone.jpg" alt="Marvel Pace on a phone" width="30%">
</p>

## How it's built

- **React 19 + TypeScript**, built with **Vite**, with **React Router** for the pages.
- Each list's logic is plain TypeScript with no React (`model.ts` and `text.ts` in each folder under `src/lists/`, plus `progress.ts` in the other three lists). It builds the list and works out your progress and every text on the page, so it can be tested on its own.
- `useStoredState` (`src/shared/storage.ts`) keeps state in localStorage and follows changes made in other tabs, or from my account.
- **Sync** (`src/sync/`): localStorage stays what every page reads. A small engine copies each list to and from Cloud Firestore (`users/{uid}/lists/{list}`). Each list remembers the copy both sides last agreed on, so ticks added on either side are all kept, and an untick on either side stays unticked. That copy stays after signing out, so "Clear my ticks" says when it will reach the account too. Every send reads the account's copy from the server and writes in one go (a transaction), so a weak connection or another device writing at the same moment never loses a tick. If the account can't be reached, nothing changes on either side and it tries again later. The engine talks to a small `Cloud` interface, so it's tested with a pretend account in memory. The Firebase code is a separate chunk that loads only on sign-in.
- **Security rules** (`firestore.rules`): only my account can read or write, only the four lists (and the first English Log's old name), only the three fields, each write the next version (`rev`), at most 200,000 characters, the server's time, and no deleting.
- Styles are plain CSS, scoped to each page, so every list keeps its own look.
- A **GitHub Actions** workflow runs lint, the format check, the tests, the build and the security rules tests on every push. When the checks pass on `main`, it publishes the site to **GitHub Pages**. `404.html` is a copy of `index.html`, so links straight to a page work there.

### Tests

Vitest and Testing Library, 335 tests, plus 11 for the security rules:

- Both lists started as single HTML files. Each list's `golden.json` is a snapshot of its old page, taken in a real browser: nine sets of ticks for One Pace Log, and fifteen sets of ticks and tags for Conan Pace. The tests check that the new code gives the same order, totals, texts, hidden titles and Next up for each one.
- Marvel Pace was new, so it has no old page to match. Its tests check the logic on a small made-up list, and check the real list: 134 titles, and Marvel's timeline of 81 titles, in order from first to last.
- English Log's tests check search, Next up, the shelves (Watching now, to pick from, Watched) and every text on a small made-up list, and check the real list: 444 lessons, each once, good video links, and no two lessons that look the same.
- Page tests draw each whole list and click through it: ticking, searching, a movie changing shelves without the page moving under your finger, the switches and tags, story order, "I've watched up to", clearing, and saving and loading a ticks file (including one in the old page's format).
- Sync's tests use a pretend account that works like the server: the first sign-in on an empty device, a new account, both sides different, a connection that fails (nothing may change), changes from another device, another device writing at the same moment, an old copy arriving late, a tab closing before the account answers, two tabs, going offline and back, a refused save, signing out, what a Clear does to the account (asked on every list's page), and only a new account that isn't mine ever being deleted. The merge has its own tests for every list's ticks and settings.
- The security rules tests run in Firebase's emulator on GitHub (it needs Java): `npx firebase-tools emulators:exec --only firestore --project demo-watch-lists "npx vitest run --config vitest.rules.config.ts"`.

```bash
npm install
npm run dev
```

```bash
npm test
```

Other scripts: `npm run build`, `npm run lint`, `npm run format`.

To switch on "Sign in with Google", put the Firebase web app's settings in `.env.local` (and the same names, without `VITE_`, as repo variables for the GitHub build): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` and `VITE_OWNER_UID`. Without them the site has no sign-in at all.

## Where the data comes from

- One Pace's part names, numbers and lengths are from One Pace's own watch page (21 December 2026). Only those facts are kept: no write-ups, pictures or video links.
- Arc places for the movies, TV specials and filler come from the [One Piece Wiki](https://onepiece.fandom.com/wiki/Story_Arcs). Each card says where its place comes from.
- Conan Pace's cases, movies and notes come from Detective Conan World, Anime Filler List, fan votes and the other sources listed on the page itself.
- Marvel Pace's dates, running times and episode counts come from Wikipedia's lists of Marvel movies and shows and each title's page (23 December 2026), and five short films' running times from TMDB. Story order is Marvel.com's "See the Complete MCU Timeline on Disney+" (22 October 2026). The phase notes are my own, with no spoilers, and the list uses no Marvel logos, posters or official pictures.
- English Log's lessons, lengths and dates come from RealLife English's YouTube channel, [Learn English With TV Series](https://www.youtube.com/@LearnEnglishWithTVSeries) (23 December 2026). I grouped them by movie and series myself. Shorts, and videos that aren't about one movie or series, are left out, and 58 lessons have no date yet.

## Pictures

- The three theme photos are free to use under the [Unsplash License](https://unsplash.com/license): [Tokyo Tower](https://unsplash.com/photos/eiffel-tower-paris-during-nighttime-qbAgdPVDD3Y) by Timo Volz, [the sailing ship](https://unsplash.com/photos/a-tall-ship-sails-on-the-ocean-at-sunset-NJCEGWjzA38) by Rafael Garcin and [New York](https://unsplash.com/photos/a-city-with-a-body-of-water-in-the-background-0FckORbGMhU) by Nadja Uzelac. Each page names its photographer.
- English Log's covers are the lessons' own thumbnails. They load straight from YouTube (`i.ytimg.com`) while you look at the page, and no copy is kept here.

This is a personal project. It isn't connected to One Pace, Toei Animation, Shueisha, TMS Entertainment, Shogakukan, Marvel Studios, Disney, RealLife English, Netflix or any streaming service, and the only videos it links to are RealLife English's own, on YouTube.
