"""Audit the shared thematic opening contract for published directory entries."""
from html.parser import HTMLParser
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.ids = []
        self.links = []
        self.directory = []
        self.summaries = []
        self.depth = 0
        self.summary = None
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, raw):
        attrs = dict(raw)
        classes = attrs.get("class", "").split()
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "a" and "href" in attrs:
            self.links.append(attrs["href"])
            if "theme-entry" in classes:
                self.directory.append(attrs["href"])
        if tag == "section":
            self.depth += 1
            if "ts-summary" in classes:
                self.summary = {"depth": self.depth, "headings": [], "paragraphs": 0, "links": []}
                self.summaries.append(self.summary)
        if self.summary is not None:
            if tag == "h2":
                self.summary["headings"].append(attrs.get("id"))
            if tag == "p":
                self.summary["paragraphs"] += 1
            if tag == "a" and "href" in attrs:
                self.summary["links"].append(attrs["href"])

    def handle_endtag(self, tag):
        if tag == "section":
            if self.summary is not None and self.summary["depth"] == self.depth:
                self.summary = None
            self.depth -= 1

def main():
    directory = Page(ROOT / "thematic-studies.html")
    vinaya = json.loads((ROOT / "themes/vinaya/study.json").read_text())
    paths = dict.fromkeys(directory.directory + [c["path"] for c in vinaya["chapters"]] +
                          ["/ethical-purification-to-jhana-research.html"])
    errors = []
    for path in paths:
        page = Page(ROOT / path.lstrip("/"))
        if len(page.summaries) != 1 or page.ids.count("extended-summary") != 1:
            errors.append(f"{path}: exactly one opening summary needed")
            continue
        summary = page.summaries[0]
        if summary["headings"] != ["extended-summary"] or summary["paragraphs"] < 2:
            errors.append(f"{path}: missing summary heading or substantial paragraphs")
        for href in summary["links"]:
            if href.startswith("#") and href[1:] not in page.ids:
                errors.append(f"{path}: missing summary evidence target {href}")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Checked {len(paths)} thematic reading pages, including Vinaya chapters.")

if __name__ == "__main__":
    main()
