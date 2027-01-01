"""Reproduce the flight scoring regression inside a standalone field note."""
import json
import re
from html import escape

if __package__:
    from .build import ROOT, asset_uri
    from .courses import all_courses
else:
    from build import ROOT, asset_uri
    from courses import all_courses


def compile_story():
    def source(name):
        return (ROOT / name).read_text(encoding="utf-8")

    docs = ROOT / "docs"
    old = json.loads(source("docs/early-flight.json"))
    current = [day[1] for day in all_courses()]
    assert len(old) == len(current) == 32
    assert all(len(course) == 26 for course in old + current)

    shared = source("src/shared.js")
    logic = (shared[shared.index("const TAU"):shared.index("const motion")]
             + shared[shared.index("const TICKS"):shared.index("let mode")]
             + source("src/engine.js"))
    decks = json.dumps([[[], course, []] for course in old + current], separators=(",", ":"))
    assert "</script" not in logic
    notices = [ROOT / "LICENSE"] + sorted((ROOT / "assets/fonts").glob("*-LICENSE.txt"))
    page = (docs / "workflow.html").read_text(encoding="utf-8")
    page = page.replace("@ENGINE@", f"const DECKS = {decks};\n{logic}")
    page = page.replace("@CASE@", source("docs/idle.js"))
    page = page.replace("@RUNNER@", escape(source("docs/jetbrains-evidence.txt")))
    page = page.replace("@FONTS@", source("src/style.css").split(":root")[0])
    page = page.replace("@NOTICE@", escape("\n".join(f.read_text(encoding="utf-8") for f in notices)))
    page = re.sub(r"@file\(([^)]+)\)", asset_uri, page)
    assert not re.search(r"@[A-Z]+@|@file\(", page)
    return page


if __name__ == "__main__":
    target = ROOT / "build" / "workflow" / "index.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(compile_story(), encoding="utf-8")
    print(f"Case study ready  |  {target.stat().st_size:,} bytes")
