# Decisions

Newest first.

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-12-23 | A song is shown only with `{meta: draft false}`; `?drafts` shows the rest locally | Simple flag, safe by default |
| 2026-12-23 | Songs found online are stored as chord charts without lyrics | Lyrics are copyrighted; they can be added by hand with `tools/convert.py` |
| 2026-12-23 | Barre chords are adapted in the file (capo, or Bm7 for Bm) | Easy to play as written |
| 2026-12-23 | The song index is generated: live by the local server, at build time for Pages | No list to maintain by hand |
| 2026-12-23 | One draft file per song on the list, with no chords until they are worked out | No made-up chords in the real app |
| 2026-12-23 | `open-songbook.bat` starts a local Python server | Browsers will not load the song files from a double-clicked page |
| 2026-12-23 | Everything is in English except the interface, which is in Spanish | Easier to work with; songs keep their own language |
| 2026-12-23 | The app lives in `web/` and is published with GitHub Actions | Pages from a branch only serves the root or `docs/`, and `docs/` is for documentation |
| 2026-12-23 | The capo is mentioned only when needed | Saying there is none adds nothing |
| 2026-12-23 | The no-barre key is shown next to the original key | The finger barre is the last thing a beginner learns |
| 2026-12-23 | In the interface, "cejilla" is the finger barre and the movable one is "capo" | Avoid confusion |
| 2026-12-23 | Songs with barre chords open already in the capo version that avoids them | Easy without touching anything |
| 2026-12-23 | Record crate design, plum palette | Chosen among three drafts (in `.priv/designs/`) |
| 2026-12-23 | One page per song, with fit, book and scroll modes | The side panel did not work and some songs are long |
| 2026-12-23 | Only two reading modes, book and scroll, on a switch with icons | Replaces the fit mode |
| 2026-12-23 | Book mode is an open book: page flip, folded corners to click; a section is cut only if that saves a turn | It should look and behave like a real songbook |
| 2026-12-23 | The tone control has only − , the key and + ; original and easy keys are marked in the list of tones | Less clutter, and no "cejilla" repeated on screen. Replaces the two shortcut tabs |
| 2026-12-23 | The list of tones shows only chords, the capo fret if any, "Tono original" and "Fácil" on every tone without a barre. No capo checkbox: a song that uses a capo keeps it | Less text and fewer choices |
| 2026-12-23 | The tone and the chord drawings form one centred column right of the page on wide screens, above it on narrow ones | The space beside the page was empty |
| 2026-12-23 | Auto-scroll has a round play/pause button and a speed slider | Symbols instead of text buttons |
| 2026-12-24 | Home page has no song count, known-chords filter or capo on the cards; sorting is an icon with a menu | Less clutter |
| 2026-12-24 | The search box also looks in the lyrics, ignoring chords, accents and punctuation | To find a song by any line she remembers |
| 2026-12-24 | Language tags are "catalán", "español" and "inglés"; several languages add up, other tags narrow down | A song has only one language |
| 2026-12-24 | Sections are marked with colour bars: verse purple, chorus red, bridge teal, intro and solo gold. Each name is shown only the first time | Chosen among four samples (`.priv/designs/section-styles.html`); less repeated text |
| 2026-12-24 | Real album covers, stored in `web/assets/img/covers/` | To recognise songs at a glance. They are copyrighted and would be published with the site |
| 2026-12-24 | Sheet chords are moved to open shapes with a capo where needed; F becomes Fmaj7, Bm becomes Bm7, slash chords lose their bass note | No finger barre in any published song |
| 2026-12-24 | The repository is public. `README.md` is in Spanish and speaks to her; the technical notes are in `docs/technical.md` | It is part of the gift |
| 2026-12-24 | The capo fret is a chip above the tone, not a line under the title. The back button is a circle | It belongs with the tone it depends on |
| 2026-12-24 | On a song page the cover lines up with the edge of the paper, with the back arrow in the space left of the book, where the window is wide enough | A tidier header |
| 2026-12-24 | Text size is one "Aa" button that opens a slider | Chosen among four samples (`.priv/designs/text-size-controls.html`); tidier than A− and A+ |
| 2026-12-24 | The page turner and scroll controls are centred under the book, not the window | The chords column pushes the book to the left |
| 2026-12-24 | The page counter is one dot per turn, with plain arrows; hidden when a song fits in one view | Chosen among four samples (`.priv/designs/page-indicator.html`); more minimal |
| 2026-12-24 | Phones only have scroll mode, and no − and + beside the tone: tapping it opens the list | Pages make little sense on a small screen, and there is less on it |
| 2026-12-24 | On phones there is no bottom bar: tone, chips, play and text size share one row above the chords, and the speed slider floats only while playing | The lyrics need the room |
| 2026-12-24 | Phone held sideways: beside the lyrics go the tone row, the chords in a grid, then play with the speed to its right | Her mock-up; the lyrics get the full height |
| 2026-12-24 | Upright phones: the tone and Aa buttons sit a little in from the edges, except on very narrow screens | Her mock-up |
| 2026-12-24 | Touch screens: one record at a time slides out by itself while scrolling, and covers are a little narrower to make room | There is no mouse to hover with |
| 2026-12-24 | Upright phones show the records in two columns | Looks better, and more songs fit on a screen |
| 2026-12-24 | "Sorpréndeme" is a small round shuffle button to the right of the title | A symbol is clear on its own |
| 2026-12-24 | Category chips take two lines at most; the rest go into a "…" menu, which lights up when one of them is picked | New categories must not push the songs down |
| 2026-12-24 | Christmas songs get the tag "navidad"; traditional ones have "Tradicional" as artist and a cover drawn by us | They have no album |
| 2026-12-24 | All I Want: slash chords plain, its Cm family as C or D7. M'agrada el Nadal: C shapes with capo 3, Dm for Bb | No finger barre |
| 2026-12-24 | "para empezar" is now "principiante", added by the app: only major and minor chords, and a key with no finger barre | New songs get it without tagging by hand |
| 2026-12-24 | The artist filter is a menu styled like the sorting one, not the browser's list | One look for both |
| 2026-12-23 | ChordPro format | A standard, editable by hand, and alignment does not break |
| 2026-12-23 | No audio synchronisation | She plays at her own pace |
| 2026-12-25 | The `/add-song` skill downloads a chord page for a song name and keeps only its chords and section labels; no lyrics are taken from the web. It replaces "nothing is scraped" | The repeated steps are written down once and the chords come without retyping. Lyrics stay copyrighted, as on 2026-12-23 |

## Still open
- The deadline.
