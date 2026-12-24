"""Lists the song files. Shared by the local server and the publishing build."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"

# A song is a draft unless its header says otherwise.
NOT_DRAFT = re.compile(r"^\s*\{\s*meta\s*:\s*draft\s+false\s*\}", re.IGNORECASE | re.MULTILINE)


def is_published(path):
    return bool(NOT_DRAFT.search(path.read_text(encoding="utf-8-sig", errors="replace")))


def index_json(folder, include_drafts):
    files = sorted(p for p in folder.glob("*.cho") if include_drafts or is_published(p))
    return json.dumps({"songs": [p.name for p in files]}, ensure_ascii=False, indent=1)
