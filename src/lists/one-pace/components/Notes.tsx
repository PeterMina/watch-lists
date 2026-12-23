const wiki = (page: string) => `https://onepiece.fandom.com/wiki/${page}`

/** "How this list works": what's in it, how to use it, and where it comes from. */
export function Notes({ parts, arcs }: { parts: number; arcs: number }) {
  return (
    <section className="notes" aria-labelledby="notes-h">
      <h2 id="notes-h">How this list works</h2>
      <div>
        <h3>What's in it</h3>
        <ul>
          <li>
            Every One Pace part, in One Pace's order: {parts} parts in {arcs} arcs. The names, numbers and lengths come
            from One Pace's watch page, read on 21 December 2026. I kept only those: no write-ups, pictures or links.
          </li>
          <li>One Pace already cuts the filler and the slow bits, so there's nothing to skip here.</li>
          <li>
            Two arcs aren't finished in One Pace yet: Wano is missing parts 64 to 86, and Egghead is missing parts 24 to
            38. For those, the list gives the normal anime episodes to watch instead, from One Pace's own note on each
            arc.
          </li>
          <li>
            Elbaph, the arc after Egghead, has no One Pace parts yet. Its anime episodes are in the list: 1156 to 1180,
            shown from April to September 2026. The One Piece Wiki has pages up to episode 1180. Since April 2026 the
            anime makes at most 26 episodes a year, so it's not slow like before.
          </li>
          <li>
            "One Piece Fan Letter" is a one-episode special. One Pace lists it at the end. I put it right after Return
            to Sabaody, because the One Piece Wiki says it's set at that time.
          </li>
          <li>One Pace's April Fools' joke from 2025 is at the very end. Skip it if you like.</li>
          <li>
            The 15 One Piece movies that are out are in the list as optional extras, each one where it fits in the
            story. They stay hidden until you press "Show movies and specials". They're the normal films, not One Pace.
            The One Piece Wiki gives a place for 10 of them, and one more gets its place from its lead-in TV episodes.
            For the other 4 the wiki gives no exact place, so I chose one. Each movie says which.
          </li>
          <li>
            So are the 14 TV specials in the wiki's list, from 2000 to 2026, behind the same switch. Its 15th, "One
            Piece Fan Letter", was already in the list from One Pace. The wiki gives one place for 8 of them, and two
            possible places for 2 more (I chose one). For the last 4 it gives none, so I chose. Each special says which.
          </li>
          <li>
            Some movies and specials only retell arcs you'll have seen already. Their notes say so, and you can skip
            them.
          </li>
          <li>
            Where a few share a spot, they go in story order where the wiki gives one, and otherwise in the order they
            came out. The next movie is due in August 2027 and one more is planned for 2029. They aren't in the list
            yet.
          </li>
          <li>Left out: the wiki's recap specials (clip shows) and the crossover episodes with other shows.</li>
          <li>
            The 16 filler arcs (made for the anime, not in the manga) are in the list as optional extras: 76 episodes,
            about 30 hours. They stay hidden until you press "Show filler". They don't count toward "Next up" or the
            total time, so One Pace's path stays as it is. Each sits where the wiki puts it. Two that the wiki only
            places "during Wano" sit right before the movie they lead into. Single filler episodes outside these arcs
            aren't in the list.
          </li>
        </ul>
      </div>
      <div>
        <h3>Using it</h3>
        <ul>
          <li>
            Titles of parts, movies and specials you haven't reached are hidden, so they don't give anything away. "Show
            all titles" shows them.
          </li>
          <li>
            "Show movies and specials" shows the movie and TV special cards (red edge). They work like filler: tick the
            ones you watch, and they're counted apart ("Plus 1 movie"). They never change "Next up" or the total time,
            so One Pace's path stays as it is. Their titles stay hidden until you reach them.
          </li>
          <li>
            "Show filler" shows the filler arcs in grey, dotted cards. Tick the episodes you watch. They're counted
            apart ("Plus 3 filler episodes") and never change "Next up". Their names stay hidden until you reach them.
          </li>
          <li>Your ticks are saved in this browser only, and nowhere else. Another browser or phone starts empty.</li>
          <li>
            To keep a copy, press "Save my ticks to a file". The file goes to your Downloads folder. "Load ticks from a
            file" brings them back, in this browser or another one. Loading replaces the ticks you have now, so the page
            asks first.
          </li>
          <li>
            Many parts also come as an English dub, and a few as a longer "extended" cut, from One Pace. Each arc says
            which.
          </li>
          <li>
            The anime episodes in the list are on Crunchyroll. The One Piece Wiki gives a Crunchyroll date for them.
          </li>
          <li>Lengths of the anime episodes are about 24 minutes each, so totals that include them say "about".</li>
        </ul>
        <h3>Sources</h3>
        <ul>
          <li>One Pace's watch page (parts, order, lengths, and which episodes the missing parts cover).</li>
          <li>
            One Piece Wiki: <a href={wiki('Elbaph_Arc')}>Elbaph Arc</a>,{' '}
            <a href={wiki('One_Piece_(Anime)')}>One Piece (Anime)</a>, <a href={wiki('Episode_1156')}>Episode 1156</a>,{' '}
            <a href={wiki('Episode_1180')}>Episode 1180</a> and{' '}
            <a href={wiki('One_Piece_Fan_Letter')}>One Piece Fan Letter</a>.
          </li>
          <li>
            One Piece Wiki, for the movies: <a href={wiki('One_Piece_Movies')}>One Piece Movies</a>, each film's own
            page (place and length), and <a href={wiki('Z%27s_Ambition_Arc')}>Z's Ambition Arc</a> for Movie 12. Read on
            21 December 2026.
          </li>
          <li>
            One Piece Wiki, for the TV specials: <a href={wiki('Story_Arcs#TV_Specials_2')}>Story Arcs</a> (its list of
            TV specials) and each special's own page (place). Their lengths come from MyAnimeList, because the wiki
            doesn't give them. Read on 21 December 2026.
          </li>
          <li>
            One Piece Wiki, for the filler arcs: <a href={wiki('Story_Arcs#Anime-Only_Arcs')}>Story Arcs</a> (its list
            of anime-only arcs) and each arc's own page (episodes and place). Read on 21 December 2026.
          </li>
        </ul>
      </div>
    </section>
  )
}
