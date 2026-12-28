"""Audit the shared thematic reader contract for all public directory studies."""
from html.parser import HTMLParser
from pathlib import Path
import json
from urllib.parse import unquote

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
        self.main = False
        self.reader = False
        self.styles = []
        self.scripts = []
        self.sections = []
        self.navs = []
        self.nav = None
        self.details = []
        self.detail = None
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, raw):
        attrs = dict(raw)
        classes = attrs.get("class", "").split()
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "main":
            self.main = True
            self.reader |= "ebs-thematic-reader" in classes
        if tag == "link" and attrs.get("rel") == "stylesheet":
            self.styles.append(attrs.get("href", "").split("?")[0])
        if tag == "script":
            self.scripts.append(attrs.get("src", "").split("?")[0])
        if tag == "nav" and self.main and set(classes) & {"ts-reading-nav", "w-index"}:
            self.nav = []
            self.navs.append(self.nav)
        if tag == "a" and "href" in attrs:
            self.links.append(attrs["href"])
            if "theme-entry" in classes:
                self.directory.append(attrs["href"])
            if self.nav is not None:
                self.nav.append(attrs["href"])
        if tag == "section":
            if self.main and self.depth == 0 and "ts-hero" not in classes:
                self.sections.append(classes)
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
        if tag == "details" and "ebs-research-detail" in classes:
            self.detail = {"summary": 0, "links": 0}
            self.details.append(self.detail)
        if self.detail is not None:
            if tag == "summary":
                self.detail["summary"] += 1
            if tag == "a" and attrs.get("href"):
                self.detail["links"] += 1

    def handle_endtag(self, tag):
        if tag == "section":
            if self.summary is not None and self.summary["depth"] == self.depth:
                self.summary = None
            self.depth -= 1
        if tag == "main":
            self.main = False
        if tag == "nav":
            self.nav = None
        if tag == "details":
            self.detail = None

def main():
    directory = Page(ROOT / "thematic-studies.html")
    vinaya = json.loads((ROOT / "themes/vinaya/study.json").read_text())
    paths = dict.fromkeys(directory.directory + [c["path"] for c in vinaya["chapters"]] +
                          ["/ethical-purification-to-jhana-research.html",
                           "/ethical-purification-in-early-buddhism-research.html"])
    errors = []
    for path in [*paths, "/texts/dhamma-path-guide.html"]:
        page = Page(ROOT / path.lstrip("/"))
        if not page.reader or "/assets/thematic-reader.css" not in page.styles or "/assets/thematic-reader.js" not in page.scripts:
            errors.append(f"{path}: missing shared reader layer")
        for detail in page.details:
            if detail["summary"] != 1 or not detail["links"]:
                errors.append(f"{path}: evidence disclosure needs one label and retained sources")
        if path == "/texts/dhamma-path-guide.html":
            continue # The narrative guide has an opening story, not a thematic summary.
        if len(page.summaries) != 1 or page.ids.count("extended-summary") != 1:
            errors.append(f"{path}: exactly one opening summary needed")
            continue
        summary = page.summaries[0]
        if summary["headings"] != ["extended-summary"] or summary["paragraphs"] < 2 or not summary["links"]:
            errors.append(f"{path}: missing summary heading, substantial paragraphs, or evidence link")
        if not page.sections or "ts-summary" not in page.sections[0]:
            errors.append(f"{path}: opening summary must precede substantive chapters")
        if any(not nav or nav[0] != "#extended-summary" for nav in page.navs):
            errors.append(f"{path}: local study contents must begin with the summary")
        for href in summary["links"]:
            if href.startswith("#") and unquote(href[1:]) not in page.ids:
                errors.append(f"{path}: missing summary evidence target {href}")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Checked {len(paths)} thematic reading pages, including Vinaya chapters and research dossiers, plus The Path to Liberation.")

if __name__ == "__main__":
    main()
