# Technical notes

A small web songbook with chords. Vanilla HTML, CSS and JavaScript, no
dependencies.

Code, file names, documents and notes are in English. The interface and the main
[README](../README.md) are in Spanish, and songs keep their own language.

## Structure

```
.
├── README.md               For her, in Spanish
├── open-songbook.bat       Double-click to open the songbook
├── add-lyrics.bat          Double-click after pasting sheets into .priv/raw-lyrics
├── publish.bat             Double-click to upload changes; GitHub then publishes them
├── web/                    The app
│   ├── index.html
│   ├── css/
│   │   ├── base.css        Filters, diagrams and lyric lines
│   │   └── app.css         Colours, home page and song page
│   ├── js/
│   │   ├── app.js          Home, reading modes and keys
│   │   ├── chordpro.js     Loads and reads the .cho files
│   │   ├── transpose.js    Chord transposition
│   │   ├── render.js       Covers, diagrams and lyric lines
│   │   └── filters.js      Search and filters
│   ├── songs/              One song per file (.cho)
│   └── assets/img/covers/
├── .claude/skills/add-song/  Skill that adds a song from a chord page (SKILL.md)
├── docs/                   What we want to build
├── notes/                  Decisions and findings
├── tools/                  Local server, publishing build and converter
├── .github/workflows/      Publishing to GitHub Pages
└── .priv/                  Local only: old drafts and pasted sheets (not committed)
```

## Running it locally

Double-click `open-songbook.bat` (needs Python 3). It starts a small local server
and opens the browser. Close its window to stop it.

Opening `web/index.html` directly does not work: the browser will not load the song
files that way.

## Adding a song

Put a `.cho` file in `web/songs/` and reload the page. See the
[song format](song-format.md). Only songs marked `{meta: draft false}` are shown.
To review drafts locally, open `http://localhost:8000/?drafts`.

## Publishing

On GitHub, under *Settings → Pages → Source*, choose **GitHub Actions**. Every push
to `main` builds `dist/` (the app without drafts) and publishes it.

## Lyrics and covers

Song lyrics and album art belong to their authors and publishers. They are here
for private, family use.

## Documents

- [Goals and phases](goals.md)
- [Ideas](ideas.md)
- [Song format](song-format.md)
- [Song list](song-list-ideas.md)
- [Decisions](../notes/decisions.md)
- [Findings](../notes/findings.md)
