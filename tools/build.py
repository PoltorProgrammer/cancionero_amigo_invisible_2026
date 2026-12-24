"""Builds dist/, the folder that gets published: web/ without the draft songs."""
import shutil

from songs import ROOT, WEB, index_json, is_published

DIST = ROOT / "dist"


def main():
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(WEB, DIST)
    songs = DIST / "songs"
    for path in songs.glob("*.cho"):
        if not is_published(path):
            path.unlink()
    (songs / "index.json").write_text(index_json(songs, include_drafts=False), encoding="utf-8")
    print(f"Built {DIST.name}/ with {len(list(songs.glob('*.cho')))} published song(s).")


if __name__ == "__main__":
    main()
