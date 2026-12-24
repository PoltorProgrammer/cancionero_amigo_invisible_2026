"""Turns text with chords above the lyrics into ChordPro.

    py tools/convert.py song.txt
    py tools/convert.py song.txt --shift -3               (chords three semitones down)
    py tools/convert.py song.txt --into web/songs/x.cho   (replaces the body, keeps the header)
    py tools/convert.py --all             (every sheet in .priv/raw-lyrics; see add-lyrics.bat)

Invisible characters and guitar tab blocks are removed.
"""
import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

CHORD = re.compile(r"^[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M|[0-9#b+\-()°ºø])*(?:/[A-G][#b]?)?$")
NOTES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
FLATS = {"Db": "C#", "D#": "Eb", "Gb": "F#", "G#": "Ab", "A#": "Bb"}
# Words found in headings, with the ChordPro section and the label shown on screen.
HEADINGS = [
    (("chorus", "estribillo", "tornada"), "chorus", "Estribillo"),
    (("bridge", "puente", "pont"), "bridge", "Puente"),
    (("intro", "entrada"), "verse", "Entrada"),
    (("solo",), "verse", "Solo"),
    (("outro", "final"), "verse", "Final"),
    (("verse", "estrofa", "part"), "verse", "Estrofa"),
]
TAB_LINE = re.compile(r"^\s*[A-Ga-g][#b]?\s*\|")


def shift(chord, steps):
    def move(match):
        note = FLATS.get(match[0], match[0])
        return NOTES[(NOTES.index(note) + steps) % 12] if note in NOTES else match[0]
    return re.sub(r"[A-G][#b]?", move, chord) if steps % 12 else chord


def clean(text):
    text = re.sub("[\u200b\u200c\u200d\ufeff]", "", text).replace("\u00a0", " ").replace("\u00b4", "'")
    text = re.sub(r"(?m)^[ \t]*https?://\S+[ \t]*(\r?\n|$)", "", text)
    return re.sub(r" +,(?=\S)", ", ", text).expandtabs()


def is_chord_line(line):
    words = line.replace("...", " ").split()
    return bool(words) and all(CHORD.match(w) for w in words)


def chord_list(line, steps):
    return " ".join(f"[{shift(c, steps)}]" for c in line.replace("...", " ").split())


def heading(line):
    """Returns (section, label, chords on the same line), or None."""
    found = re.match(r"^\s*\[([^\]]+)\]\s*(.*)$", line)
    if found and not CHORD.match(found[1]):
        name, rest = found[1].lower(), found[2]
    elif re.match(r"^\s*[A-Za-z]+[\s\d]*:?\s*$", line):
        name, rest = line.lower(), ""
    else:
        return None
    if name.startswith("tab"):
        return "tab", "", ""
    for words, section, label in HEADINGS:
        if any(word in name for word in words):
            return section, label, rest
    return None


def merge(chords, lyric, steps):
    """Inserts each chord into the lyric at the column where it was written."""
    out, done = "", 0
    for found in re.finditer(r"\S+", chords):
        column = found.start()
        out += lyric[done:column].ljust(column - done) + f"[{shift(found[0], steps)}]"
        done = column
    return (out + lyric[done:]).rstrip()


def convert(text, steps=0):
    lines = clean(text).splitlines()
    out, section, label, skipping, i = [], None, "Estrofa", False, 0

    def close():
        nonlocal section
        if section:
            out.append(f"{{end_of_{section}}}")
            out.append("")
            section = None

    def open_section(kind):
        nonlocal section
        section = kind
        out.append(f"{{start_of_{kind}: {label}}}")

    while i < len(lines):
        line = lines[i].rstrip()
        found = heading(line)
        if found:
            close()
            skipping = found[0] == "tab"
            if not skipping:
                kind, label, rest = found
                open_section(kind)
                if is_chord_line(rest):
                    out.append(chord_list(rest, steps))
        elif skipping or TAB_LINE.match(line):
            pass
        elif not line:
            # A chorus keeps its blank lines; other sections end here.
            if section and section != "chorus" and not out[-1].startswith("{start_of_"):
                close()
        else:
            if not section:
                open_section("verse")
            if not is_chord_line(line):
                out.append(line.strip())
            else:
                below = lines[i + 1].rstrip() if i + 1 < len(lines) else ""
                if below and not is_chord_line(below) and not heading(below):
                    out.append(merge(line, below, steps))
                    i += 1
                else:
                    out.append(chord_list(line, steps))
        i += 1
    close()
    return "\n".join(out).rstrip() + "\n"


def header_of(song):
    """The title, artist, key, capo, meta and # lines of a .cho file."""
    keep = re.compile(r"^\s*(#|\{\s*(title|artist|key|capo|meta)\b)", re.IGNORECASE)
    return "".join(line + "\n" for line in song.splitlines() if keep.match(line))


def add_all():
    """Puts each pasted sheet into the song of the same name, if the sheet is the newer file.

    The key and capo are dropped from the header: they belonged to the old chords.
    """
    added = 0
    for sheet in sorted((ROOT / ".priv" / "raw-lyrics").glob("*")):
        if sheet.suffix.lower() not in (".txt", ".md"):
            continue
        name = sheet.stem.lower().replace("_", "-")
        song = ROOT / "web" / "songs" / f"{name}.cho"
        text = sheet.read_text(encoding="utf-8-sig", errors="replace")
        if not clean(text).strip():
            continue
        if not song.exists():
            print(f"{sheet.name}: there is no song called {name}.cho")
        elif sheet.stat().st_mtime > song.stat().st_mtime:
            header = header_of(song.read_text(encoding="utf-8-sig"))
            header = re.sub(r"(?mi)^\s*\{\s*(key|capo)\b.*\n", "", header)
            song.write_text(header + "\n" + convert(text), encoding="utf-8", newline="\n")
            print(f"{sheet.name}: added to {song.name}")
            added += 1
    print(f"{added} song(s) updated.")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("file", nargs="?")
    parser.add_argument("--all", action="store_true", help="add every sheet in .priv/raw-lyrics")
    parser.add_argument("--shift", type=int, default=0, help="semitones to move the chords")
    parser.add_argument("--into", help="song file whose body gets replaced")
    args = parser.parse_args()
    if args.all:
        return add_all()
    if not args.file:
        parser.error("give a file, or --all")
    with open(args.file, encoding="utf-8-sig", errors="replace") as handle:
        body = convert(handle.read(), args.shift)
    if args.into:
        with open(args.into, encoding="utf-8-sig") as handle:
            header = header_of(handle.read())
        with open(args.into, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(header + "\n" + body)
        print(f"Written to {args.into}")
    else:
        sys.stdout.reconfigure(encoding="utf-8")
        print(body, end="")


if __name__ == "__main__":
    main()
