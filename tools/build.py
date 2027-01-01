"""Turn the project into a double-clickable, network independent arcade."""
import base64
import json
import re
from pathlib import Path

if __package__:
    from .courses import all_courses
    from .pacer import pace
else:
    from courses import all_courses
    from pacer import pace

ROOT = Path(__file__).resolve().parents[1]
MIME = {"webp": "image/webp", "woff2": "font/woff2", "mp3": "audio/mpeg"}
SOURCES = ["shared", "audio", "engine", "graphics", "bank", "flight", "hunt", "scores", "cards", "ui", "spectator",
           "app"]


def asset_uri(match):
    path = ROOT / "assets" / match[1]
    mime = MIME[path.suffix[1:]]
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{encoded}"


def compile_game():
    folder = ROOT / "src"
    js = "\n".join((folder / f"{part}.js").read_text(encoding="utf-8") for part in SOURCES)
    page = (folder / "index.html").read_text(encoding="utf-8")
    css = (folder / "style.css").read_text(encoding="utf-8")
    courses = all_courses()
    decks = json.dumps([deck + [pace(deck)] for deck in courses], separators=(",", ":"))
    page = page.replace("@STYLE@", css).replace("@SCRIPTS@", js).replace("@DECKS@", decks)
    demo = json.loads((ROOT / "assets/ace.json").read_text(encoding="utf-8"))
    page = page.replace("@DEMO@", json.dumps(demo, separators=(",", ":")).replace("<", "\\u003c"))
    page = re.sub(r"@file\(([^)]+)\)", asset_uri, page)
    notices = [ROOT / "LICENSE"] + sorted((ROOT / "assets" / "fonts").glob("*-LICENSE.txt"))
    licenses = "\n\n".join(f"{item.name}\n{item.read_text(encoding='utf-8')}" for item in notices)
    page = page.replace("@NOTICES@", licenses)
    assert "@file(" not in page
    return page


if __name__ == "__main__":
    target = ROOT / "build" / "index.html"
    target.parent.mkdir(exist_ok=True)
    target.write_text(compile_game(), encoding="utf-8")
    print(f"{target.name} ready  |  {target.stat().st_size:,} bytes")
