"""Validate study pages using only the Python standard library."""
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
TITLES = ["Context", "Core Teaching", "Textual Analysis", "Comparative Study",
          "Interpretations", "Connections", "Practice Implications"]


class Study(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.headings = []
        self.ids = []
        self.nav = []
        self.entries = []
        self.mode = self.heading = None
        self.hidden = 0
        self.in_part = False
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "section" and "study-part" in a.get("class", "").split():
            self.in_part = True
        if "id" in a:
            self.ids.append(a["id"])
        if "data-discourse" in a:
            self.entries.append(a["data-discourse"])
        if tag in ("script", "style", "template"):
            self.hidden += 1
        if tag == "nav" and "ts-reading-nav" in a.get("class", "").split():
            self.mode = "nav"
        if self.mode == "nav" and tag == "a":
            self.nav.append(a.get("href"))
        if re.fullmatch("h[1-6]", tag):
            self.heading = tag
            if tag in ("h1", "h2"):
                self.headings.append([tag, a.get("id"), "", ""])

    def handle_data(self, data):
        if self.hidden or not self.headings or self.mode == "nav":
            return
        if self.heading in ("h1", "h2"):
            self.headings[-1][2] += data
        elif not self.heading and self.in_part:
            self.headings[-1][3] += data

    def handle_endtag(self, tag):
        if tag in ("script", "style", "template"):
            self.hidden -= 1
        if tag == self.heading:
            self.heading = None
        if tag == "nav":
            self.mode = None
        if tag == "section":
            self.in_part = False

    def errors(self):
        if [h[0] for h in self.headings] != ["h1"] + ["h2"] * 7:
            yield "Expected one h1 followed by seven h2 headings"
        if not self.headings or not self.headings[0][2].strip():
            yield "Missing discourse title"
        sections = [h for h in self.headings if h[0] == "h2"]
        names = [" ".join(h[2].split()) for h in sections]
        if names != TITLES:
            yield f"Wrong names or order. Found {names}, expected {TITLES}"
        for _, anchor, title, body in sections:
            if not anchor or self.ids.count(anchor) != 1:
                yield f"Missing or duplicate heading id for {title}"
            if not any(c.isalpha() for c in body) or body.strip().lower() in {"todo", "tbd"}:
                yield f"Empty section {title}"
        if self.nav != ["#" + (h[1] or "") for h in sections]:
            yield "Study navigation must link to the seven headings in order"


def main():
    directory = ROOT / "texts"
    entries = Study(directory / "sutta-studies.html").entries
    errors = []
    if not entries or len(entries) != len(set(entries)):
        errors.append("Missing or repeated directory entries")
    paths = set()
    for entry in entries:
        if not re.fullmatch(r"[a-z0-9._-]+", entry):
            errors.append(f"Invalid discourse id {entry}")
            continue
        paths.add(directory / (entry + ".html"))
    for path in directory.glob("*.html"):
        if re.fullmatch(r"(?:mn|sn|an|dn|kn|ud|iti|snp|dhp)[0-9]+(?:[.-][0-9]+)*", path.stem) and path not in paths:
            errors.append(f"{path.name} missing from directory")
            paths.add(path)
    for path in sorted(paths):
        if not path.is_file():
            errors.append(f"{path.name} missing")
            continue
        errors.extend(f"{path.name} — {msg}" for msg in Study(path).errors())
    print(f"{len(paths)} studies checked, {len(errors)} errors")
    for error in errors:
        print(error)
    return int(bool(errors))


if __name__ == "__main__":
    sys.exit(main())
