"""Downloads a chord page for a song and saves it, untouched, in .priv/downloads/.

    py .claude/skills/add-song/scripts/download-html.py "stand by me"
    py .claude/skills/add-song/scripts/download-html.py "stand by me" https://example.com/page

Without a URL it takes the first search result for "<song> acordes".
The page is only saved, never run. The add-song skill reads it as text.
"""
import re
import sys
import unicodedata
from pathlib import Path

import requests
from bs4 import BeautifulSoup
from googlesearch import search

# .claude/skills/add-song/scripts/ -> repository root
ROOT = Path(__file__).resolve().parents[4]
DOWNLOADS = ROOT / ".priv" / "downloads"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}


def slugify(text: str) -> str:
    """Lowercase, no accents, hyphens: the same form as the .cho file names."""
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-") or "output"


def find_url(phrase: str):
    return next(search(f"{phrase} acordes", num_results=1), None)


def fetch_clean_acordes_html(phrase: str, url: str | None = None):
    url = url or find_url(phrase)
    if not url:
        print("No results found. Try again with a URL.")
        return None

    response = requests.get(url, headers=HEADERS, timeout=10)
    response.raise_for_status()

    soup = BeautifulSoup(response.text, "html.parser")
    pres = soup.find_all("pre")

    if pres:
        # Pick the largest <pre> block (usually the chord/lyric chart)
        chart = max(pres, key=lambda tag: len(tag.get_text()))
        body_html = str(chart)
    else:
        body_html = response.text

    html_doc = f"""<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>{phrase} - acordes</title>
  <style>
    body {{ font-family: system-ui, sans-serif; margin: 2rem; }}
    .meta {{ margin-bottom: 1rem; color: #555; font-size: 0.9rem; }}
    pre {{ font-family: "Courier New", Courier, monospace; white-space: pre; overflow-x: auto; line-height: 1.35; }}
  </style>
</head>
<body>
  <div class="meta">Source: <a href="{url}">{url}</a></div>
  {body_html}
</body>
</html>
"""

    DOWNLOADS.mkdir(parents=True, exist_ok=True)
    out_path = DOWNLOADS / f"{slugify(phrase)}_acordes.html"
    out_path.write_text(html_doc, encoding="utf-8")
    print(f"Source: {url}")
    print(f"Saved HTML to '{out_path}'")
    return out_path


if __name__ == "__main__":
    user_phrase = sys.argv[1] if len(sys.argv) > 1 else input("Enter the song/phrase: ")
    user_url = sys.argv[2] if len(sys.argv) > 2 else None
    fetch_clean_acordes_html(user_phrase, user_url)
