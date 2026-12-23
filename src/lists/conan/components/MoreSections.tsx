// The sections under the list: every movie and extra, the official recaps, notes and sources.
// The text is the old page's, word for word, apart from three notes that only made sense on my own copy.

import type { ReactNode } from 'react'

export function MoreSections({ films }: { films: ReactNode }) {
  return (
    <>
      <section className="more">
        <div className="wrap">
          <h2>Every movie and extra, in order</h2>
          <p>
            Each one is in the list above, at the point where it came out in Japan: after the last TV episode that aired
            before it. If that point is in the middle of a case, it waits until the case ends. Magic Files 2 to 5 came
            out with a movie on the same day, so each one comes right after its movie. One movie is moved later on
            purpose, so it doesn't give away a twist. Magic Kaito 1412 was on TV every week for six months, so it is one
            block at the point where it started.
          </p>
          <p>
            Story movies are the 11 that tie in most with the main story. Two of them are there for Conan's secret: in
            Movie 3, Ran wonders if Conan is Shinichi, and in Movie 7, Shinichi is back in his own body for a short
            time. Top picks show with them: the Kaitou Kid movies (8, 14, 19, 23 and 27; Movie 3 is a story movie), the
            four Kaitou Kid OVAs (1, 4, 6 and 10), Magic Kaito 1412, both Lupin III crossovers, and Movies 4 and 6,
            which came 2nd and 3rd in a 2026 fan vote of all 28 movies (Dengeki Online). The rest of that vote's top 10
            were already story movies or Kid movies. Since 17 December 2026 every other movie shows with them too, so
            all 29 movies are in the list by default. They are standalone cases and just say "Movie". None of the movies
            is from the manga. Since 17 December 2026 the OVAs (videos made to be sold, not shown on TV) show with them
            too: OVAs 1 to 12, Magic Files 2 to 5 and Bonus File 1. The ones that aren't top picks just say "OVA". The
            TV specials show with them too, also since 17 December 2026, and just say "TV special". That includes "Time
            Travel of the Silver Sky", a short promo for Movie 8. The older Magic Kaito shows too, since later that day,
            so every movie, OVA, TV special and Magic Kaito is in the list. Magic Kaito 1412 tells most of the older
            stories again, so if you want only one, skip the older one. The 5 official recaps show too, since later that
            day, and say "Recap". They are made from old episodes, so if you watch in order you can skip them. Magic
            File 1 shows too, since later that day. It also has only old episodes, so you can skip it too. The 4
            planetarium specials show too, also since later that day, and say "Planetarium special". They were made to
            be shown only at planetariums in Japan, and each is placed by the day it was first shown. "Star Detectives
            Assemble", a Pretty Cure episode that Conan, Ran and Kogoro are in, shows too, also since later that day,
            and says "Crossover". So does "The Gold-Star Answer", the special Conan episode that followed it a week
            later. The live-action dramas show too, also since later that day, and say "Live action": four specials and
            the 13-episode series "Challenge Letter to Shinichi Kudo", which was on TV every week for three months, so
            it is one block at the point where it started. The 11 educational OVAs and the 2 web shorts show too, also
            since later that day. They are hard to find: they came out only in Japan, as tapes or discs sold with
            children's books, videos for schools, or web ads, and I found no official way to watch them today. So does
            "Amuro Secret Call", a two-minute bonus made for Movie 22, which is only on a Japanese disc. "Zero's Tea
            Time", the 6-episode spin-off about Amuro from 2022, shows too and says "Spin-off series". It is one block
            where it started, long after Movie 22, and Netflix put it out worldwide. So does "The Culprit Hanzawa", the
            12-episode comedy spin-off from late 2022, also one block where it started. The two 3D Kaitou Kid movies
            (2005 and 2006) show too, and say "3D movie". They were shown only in cinemas and never came out on video,
            so I know of no way to watch them today. So do three OVAs from "Gosho Aoyama's Collection of Short Stories"
            (1998 and 1999): two about Shinichi's parents and a short Conan extra. They came out only in Japan. Use "No
            movies" at the top to hide them all.
          </p>
          <div className="grid2" id="films">
            {films}
          </div>
        </div>
      </section>

      <section className="more">
        <div className="wrap">
          <h2>Official recaps</h2>
          <p>
            These are the closest thing to One Pace that the studio has made: old episodes cut together into one movie
            or TV special. Since 17 December 2026 all five are in the list above too, each placed by its date. If you
            watch in order, you can skip them.
          </p>
          <div className="grid2">
            <div className="film">
              <h3>The Scarlet Alibi (2021)</h3>
              <p>Shuichi Akai's story, told again.</p>
            </div>
            <div className="film">
              <h3>The Story of Ai Haibara: Black Iron Mystery Train (2023)</h3>
              <p>Ai Haibara's story, built around the Jet-Black Mystery Train.</p>
            </div>
            <div className="film">
              <h3>Detective Conan vs. Kid the Phantom Thief (2024)</h3>
              <p>Conan and Kaitou Kid.</p>
            </div>
            <div className="film">
              <h3>Black History (2007, TV special)</h3>
              <p>A recap TV special, made from old episodes.</p>
            </div>
            <div className="film">
              <h3>Love Story at Police Headquarters ~Wedding Eve~ (2022, TV special)</h3>
              <p>A recap TV special, made from old episodes.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="more">
        <div className="wrap">
          <h2>Good to know</h2>
          <ul className="notes">
            <li>
              <b>Episode numbers are the Japanese TV numbers</b>, the ones Detective Conan World and Anime Filler List
              use. Some English releases split long specials into parts, so their numbers run higher: Japanese 129 is
              English 136–139. Where I could copy the English number (up to episode 504), it is shown as "EN". If a
              number doesn't match on your service, search for the title.
            </li>
            <li>
              <b>
                The buttons at the top are tags, and "main story", "small moment" and "side story" are my own grouping.
              </b>{' '}
              Main story: the cases built around the Organization, plus the first appearances of the people in that
              story, like Jodie Starling and Masumi Sera. It also has the cases about Conan's secret: when someone finds
              out that Conan is Shinichi, when Shinichi gets his own body back for a while, and when Ran wonders if
              Conan is Shinichi. Small moment: manga cases where the Organization, the FBI or the people around them
              only show up for a short part. Side story: three threads that run next to the main story: Kaitou Kid,
              Heiji Hattori and Kazuha Toyama, and the detectives Miwako Sato and Wataru Takagi. Fan favorites, the
              movie bonus episodes and the Police Academy story have their own tags too. A case can have more than one
              tag, like "Conan vs. Kaitou Kid" (main story and Kaitou Kid), and it shows if any of its tags is on. Every
              tag starts on, so you see everything. The story tags also bring their movies and extras: Main story brings
              the 11 story movies, and Kaitou Kid brings the Kid movies, the Kid OVAs, the 3D movies and Magic Kaito.
              Heiji and Kazuha brings the 18 movies, OVAs and specials where Heiji has a part (checked on 18 December
              2026 in the cast list of each one on the Detective Conan World wiki). Short cameos and flashbacks don't
              count, some parts are small, and a few have Heiji without Kazuha. A series row (Magic Kaito, the
              live-action series) doesn't get a tag for one episode: the live-action series has Heiji and Kazuha only in
              File 9, and its note says so. On cases, Heiji and Kazuha is on the side-story picks and on 11 more cases
              in the list where Heiji has a part (checked the same day). "Clash of Red and Black" has him only in its
              first episode, so it isn't tagged for him, and its note says so. Sato and Takagi brings 5 extras: the
              recap "Love Story at Police Headquarters ~Wedding Eve~", Movies 4, 13 and 25, and the Lupin movie. The
              wiki pages of both of them name those four movies. They're police officers in almost every movie, so being
              in the cast isn't enough for them. On 19 December 2026 I checked the OVAs and specials too, with the same
              rule: the wiki pages of Sato and Takagi name none of them, so none got the tag. I also read the cast list
              of all 59 extras that aren't movies or part of a series. Sato and Takagi are both in the cast of 5 of
              them, but there the wiki has them only as police or in a big group, or names them only in the cast list,
              so those aren't tagged either. "No movies" hides every movie and extra. Movies, OVAs, Specials and
              Spin-offs choose which kinds show.
            </li>
            <li>
              <b>Fan favorites are the 25 cases fans love most.</b> I picked them from three places: a Japanese fan vote
              with 4,202 voters, IMDb ratings for every episode (a normal episode gets about 7.6 out of 10), and the
              Detective Conan World fan forum. Each one says why it's there. "Must-see" means every source loves it.
              They are shown in episode order inside the arcs. Newer episodes have fewer IMDb votes, so their scores are
              less sure. Since 17 December 2026, all 25 are in the main list. Some of them also say which side story
              they belong to.
            </li>
            <li>
              <b>How the side stories were picked</b> (14 December 2026, manga cases only). Kaitou Kid: every case Kid
              takes part in. Heiji and Kazuha: the cases about the two of them on the Japanese site gamepedia, and the
              newer ones the Detective Conan World list tags with romance. Sato and Takagi: every "Metropolitan Police
              Detective Love Story" case, plus the other cases about the two of them. Left out: Heiji cases that are
              mostly just a mystery, episodes made only for TV, the Police Academy spin-off (episodes 1029, 1038, 1042
              and 1061; added to the list on 18 December 2026, with a fifth part that has no number), and the smaller
              couples, like Sonoko and Makoto or Shiratori and Kobayashi.
            </li>
            <li>
              <b>Left out on purpose:</b> all filler episodes (stories made only for TV, not in the manga) except one
              fan favorite, the Pretty Cure crossover and the 13 bonus episodes from the movies' special edition discs
              (Movies 17 to 29) and episode 742 (a follow-up to Movie 16), and episodes where the Organization is only
              seen for a moment in the background or in a flashback. Movie 30 comes out in April 2027, so it isn't here
              yet.
            </li>
            <li>
              <b>How movies and extras are placed:</b> by the date each one came out in Japan, after the last TV episode
              that aired before it (dates from the Detective Conan World episode and movie lists, reruns ignored). That
              way, every character in it has already been introduced. Since Movie 17, most movies have a TV episode made
              as a lead-in, which aired around the day the movie came out. Those movies come right after their lead-in
              episode, so you see them in story order. Magic Files 2 to 5 go right after the movie they came out with.
              Planetarium specials are placed by the day they were first shown. The Lupin III TV special and its movie
              are crossovers, labelled "Top pick".
            </li>
            <li>
              <b>Magic Kaito is the spin-off about Kaitou Kid</b>, from the Magic Kaito manga by the same author. There
              are two versions, and both are in the list (since 17 December 2026). The first is 12 TV specials from 2010
              to 2012, placed by date like the other TV specials. The second is Magic Kaito 1412, 24 episodes from 2014
              to 2015, kept as one block where it started. 1412 tells most of the older stories again, so if you want
              only one, watch 1412. Its episodes 11, 16 and 21 have Conan in them. Each Magic Kaito episode counts as
              about 24 minutes, like a Conan episode. OVA 1 and OVA 4 are also based on Magic Kaito stories.
            </li>
            <li>
              <b>Checked again on 14 December 2026, up to episode 1223.</b> I compared the list with the Detective Conan
              World episode list (its topic tags and its list of every Organization appearance), with the first episode
              of each person in the story, and with a second list from the Japanese site ciatr. That check added 29
              cases and the missing first part of "Thirteen" (episode 578). No Organization episode has aired since
              episode 1170. Still left out: episode 13 (an older version of episode 128 with the Organization cut out),
              751–752 (Tooru Amuro only helps as a café worker) and cases with only a tiny mention, like 651, 740–741,
              759–760 and 1148–1149.
            </li>
            <li>
              <b>Checked again on 17 December 2026, for Conan's secret.</b> Heiji working out who Conan is (episodes
              57–58) was missing, so I went through every case where someone finds out Conan's secret and every time
              Shinichi gets his own body back for a while (from the Detective Conan World pages on who knows Conan's
              secret and on the antidote). That added 5 cases and moved 10 up into the main story. One of the added
              cases, 651, was left out before as a tiny mention. Two of the moved cases are about the Organization, not
              the secret: a flashback the story comes back to later (286–288) and one big Organization moment (941–942).
              About the names Gin and Vodka: in the manga, Conan learns them in the bullet train case (episode 5), but
              the TV version swapped the two men for look-alikes and cut that part, so the TV show never shows that
              moment. Left out: people who only hint that they know (their cases are in the side stories), and one
              person who finds out in a manga chapter the TV show hasn't reached yet.
            </li>
            <li>
              <b>Added later on 17 December 2026: the times Ran wonders if Conan is Shinichi.</b> I used the Detective
              Conan World list of times Ran doubts who Conan is, plus episode 4, where she asks him who he really is.
              That added 7 cases (4, 7, 96, 400, 901–902, 919–920 and 993–995) and moved 2 side-story cases up into the
              main story (573–574 and 1193–1194); they keep their side-story label. Three on the list were already in
              the main story (188–193, 690–691 and 927–928). For 919–920, 993–995 and 1193–1194 the wiki only names the
              case, so I couldn't check the scene itself. One more is in a manga chapter the TV show hasn't reached yet.
              Movie 3 is now a story movie too, because Ran wonders about Conan all through it. It's the only movie
              where she does: I checked all 29 movie pages on the wiki, and in the others she never really wonders if
              Conan is Shinichi. The same goes for the 12 OVAs, the Magic and Bonus Files and the TV specials: I checked
              them all, and none has it.
            </li>
            <li>
              <b>Times are approximate:</b> about 24 minutes a normal episode. TV specials are shorter than their TV
              slot because the slot includes ads, so a 2-hour TV special is about 1.5 hours to watch.
            </li>
            <li>
              <b>No downloads here.</b> I couldn't find anyone who has re-edited Conan the way One Pace does One Piece,
              so watch the normal episodes on a streaming service you use (for an English dub, see the next point).
              What's available changes by country, and I haven't checked it.
            </li>
            <li>
              <b>New English dub (added 18 December 2026).</b> Since July 2025, a new English dub made for TMS, the
              studio that makes the show, has been on Crunchyroll and Netflix, in sets of chosen episodes. Four sets are
              out so far: "Conan vs. The Black Organization" (July and August 2025), "Rivals of the Great Detective"
              (November 2025 and January 2026), "FBI Intervention" (May and August 2026) and "Clash of the Red and
              Black" (November 2026). 56 of their 70 episodes are in this list, in 29 cases, and those cases say "In the
              new English dub". The other 14 are episodes left out here (3, 10, 162, 242, 277–280, 335–336, 346–347 and
              371–372). Even with its name, the "Clash of the Red and Black" set stops at episode 485, so it doesn't
              have the 14-episode "Clash of Red and Black" case (491–504) yet. The cases don't say which set they are
              in, because one set's name would give something away early. This is from the Detective Conan World page on
              the English releases. I haven't checked which countries have it or how the two services number the
              episodes.
            </li>
            <li>
              <b>Spoilers kept low:</b> people are named the way the show first introduces them. The official episode
              titles can still give small things away.
            </li>
          </ul>
        </div>
      </section>

      <section className="more">
        <div className="wrap">
          <h2>Sources</h2>
          <ul className="sources">
            <li>
              <a href="https://www.detectiveconanworld.com/wiki/Black_Organization_Appearances">
                Detective Conan World: Black Organization appearances
              </a>
            </li>
            <li>
              <a href="https://www.detectiveconanworld.com/wiki/Anime">Detective Conan World: anime episode list</a>{' '}
              (Japanese and English numbers, manga sources)
            </li>
            <li>
              <a href="https://www.animefillerlist.com/shows/detective-conan">Anime Filler List: Detective Conan</a>{' '}
              (canon or filler for every episode)
            </li>
            <li>
              <a href="https://www.detectiveconanworld.com/wiki/Movies">Detective Conan World: movies</a> and{' '}
              <a href="https://www.detectiveconanworld.com/wiki/Compilation_movies">compilation movies</a>
            </li>
            <li>
              <a href="https://www.detectiveconanworld.com/wiki/Specials">Detective Conan World: TV specials</a>
            </li>
            <li>
              <a href="https://www.detectiveconanworld.com/wiki/Magic_Kaito:_Kid_the_Phantom_Thief">
                Detective Conan World: Magic Kaito, the 2010 specials
              </a>{' '}
              and <a href="https://www.detectiveconanworld.com/wiki/Magic_Kaito_1412">Magic Kaito 1412</a>
            </li>
            <li>
              <a href="https://ranking.net/rankings/best-conan-kamikai">
                Minna no Ranking: Detective Conan best episodes vote
              </a>{' '}
              (Japanese, 4,202 voters)
            </li>
            <li>
              <a href="https://www.imdb.com/title/tt0131179/episodes/">IMDb: Detective Conan episode ratings</a>
            </li>
            <li>
              <a href="https://www.detectiveconanworld.com/forum/topic/11-favorite-episodes/">
                Detective Conan World forum: Favorite Episodes
              </a>
              ,{' '}
              <a href="https://www.detectiveconanworld.com/forum/topic/386-favorite-ao-episodes/">
                Favorite AO Episodes
              </a>{' '}
              and{' '}
              <a href="https://www.detectiveconanworld.com/forum/topic/3936-episodes-that-gave-you-chills/">
                Episodes that gave you chills
              </a>
            </li>
            <li>
              <a href="https://note.com/clear_daisy9076/n/n201e22b21834">
                conan-freak: essential episodes of the Organization story
              </a>{' '}
              (Japanese)
            </li>
            <li>
              <a href="https://ciatr.jp/topics/335628">ciatr: Black Organization must-watch episodes</a> (Japanese,
              updated September 2026)
            </li>
            <li>
              <a href="https://gamepedia.jp/story/archives/2198">
                gamepedia: Detective Conan couples and their key episodes
              </a>{' '}
              (Japanese, updated October 2024)
            </li>
          </ul>
        </div>
      </section>
    </>
  )
}
