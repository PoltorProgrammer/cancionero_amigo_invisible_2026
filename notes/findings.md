# Findings

## Publishing
- A static site cannot ask which files are in a folder. It needs an index
  generated at publish time.
- When `index.html` is opened by double-click, the browser will not `fetch` other
  files, so it needs the local server (`open-songbook.bat`).
- The publishing workflow has not run yet.

## Music
- The capo moves **every** chord, so the whole song has to be considered. For F,
  Bb and C, capo 1 still leaves a barre chord (B); capo 3 leaves none.
- Sounding key = shapes played + capo fret.
- "Stand by Me" is in A. With capo 2 it is played with G, Em, C and D.
- Some songs keep a barre chord with every capo up to fret 7.

## Screen
- Book mode uses CSS columns. Pages must be counted again once the web font has
  loaded, or there are too many.
- Animating opacity on an element with `preserve-3d` flattens it, so the back of a
  turning page shows mirrored. Fade the faces instead.
- On a phone, book mode produces many pages; scroll mode works better.

## Legal
- Lyrics and album art are copyrighted. A public site may get takedown requests.
- Claude does not copy full protected lyrics from the internet. It can help with
  chords, keys and converting pasted text to ChordPro.

## Data still to confirm
- Chords come from community sheets. None has been checked by ear.
- Ultimate Guitar pages return only the title when fetched; LaCuerda reads well.
- Tags are guesses.
- The artist of "In the Night" is unknown.
- The artists of the other songs were filled in from the titles; check the versions.
- Sheets pasted from chord sites carry zero-width spaces and tab blocks;
  `tools/convert.py` removes both.
- The two sources for Boig per tu disagree on the key (G and F). The file now
  follows the sheet in `.priv/raw-lyrics/` (G).
- The iTunes Search API (no key) gives album art: ask for `600x600bb` instead of
  the `100x100bb` in `artworkUrl100`. It often lists compilations first, so pick
  the original album by name.
- La Marina està morena (Figa Flawas) has a sheet but is not in
  `docs/song-list-ideas.md`. In the night is on the list but has no sheet.
- No sheet yet for Caminando por la vida or Como Camarón. Bamboleo and Wonderwall sheets are in Em shapes, capo 2.

## Christmas carols (2026-12-24)

- Words: the Nadales booklet of the Mollerussa music school (emmm.mollerussa.cat). Caga tió is written from the common version.
- Chords: acordscatala.cat, moved to open shapes. Not checked by ear.
