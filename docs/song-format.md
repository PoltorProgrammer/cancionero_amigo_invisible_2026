# Song format

A song is a [ChordPro](https://www.chordpro.org/) text file with the `.cho`
extension in `web/songs/`. File names are lowercase with hyphens:
`stand-by-me.cho`.

## Example

```
{title: Stand by Me}
{artist: Ben E. King}
{key: G}
{capo: 2}
{meta: draft false}
{meta: tags clásica, inglés}

{start_of_verse: Estrofa}
[G]Aquí va la primera frase de la letra
[Em]aquí va la segunda frase
{end_of_verse}

{start_of_chorus: Estribillo}
[G]Primera frase del estribillo
{end_of_chorus}
```

Header keys are in English. Anything shown on screen (tags, section
labels) is written in Spanish.

## Adding lyrics
Save the song as text with the chords above the lyrics and run
`py tools/convert.py song.txt --into web/songs/song-name.cho` (without `--into`
it only prints the result). Use `--shift -3` to move the chords down three
semitones. Paste the result under the header.

## Header
| Line | Required | Meaning |
| --- | --- | --- |
| `{title: …}` | Yes | Title |
| `{artist: …}` | Yes | Artist |
| `{key: …}` | Yes | Key of the chords as written |
| `{capo: N}` | Only with a capo | Fret. Leave the line out if there is none |
| `{meta: draft false}` | To show it | Without this line, or with `true`, the song is a draft |
| `{meta: tags …}` | No | Comma-separated. Do not write `principiante`: the app adds it to songs with only major and minor chords and no finger barre |
| `{meta: original_key …}` | No | Only if the written chords, with their capo, do not sound like the original |
| `{meta: cover …}` | No | File in `web/assets/img/covers/` |

## Lyrics and chords
- A chord goes in square brackets, just before the syllable where it changes.
- Chords use letter names: `C D E F G A B`, with `m`, `7`, `#` and `b`.
- Verses use `{start_of_verse: …}`, choruses `{start_of_chorus: …}` and bridges
  `{start_of_bridge: …}`.
- An intro or outro without lyrics is a line of chords only: `[G] [Em] [C] [D]`.
- `{chorus}` repeats the last chorus.
- `{comment: …}` shows a note on screen. Lines starting with `#` are never shown.
- Other ChordPro directives are ignored.

A draft is hidden, and left out of the published site. To review drafts locally,
add `?drafts` to the address: `http://localhost:8000/?drafts`. The file can still be read in the repository if it is public.
