# Tools

- `serve.py`: local server with a live song index. Started by `open-songbook.bat`.
- `build.py`: builds `dist/` for publishing, without draft songs.
- `songs.py`: song listing shared by both.
- `convert.py`: turns text with chords above the lyrics into ChordPro. Removes
  invisible characters and tab blocks; `--into` replaces a song's body and keeps
  its header. `--all` (or `add-lyrics.bat`) does this for every sheet in
  `.priv/raw-lyrics/` that is newer than its song.
