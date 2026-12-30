#!/usr/bin/env python3
"""Build the seven Vinaya study pages from editable HTML and metadata.

Uses Python's standard library only. Run from any working directory.
The HTML fragments, not the generated complete pages, are the content source.
"""

from __future__ import annotations

import argparse
from collections import Counter
from datetime import date
from html import escape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
STUDY_DIR = ROOT / "themes" / "vinaya"
MANIFEST = STUDY_DIR / "study.json"
CHAPTER_MARKER = "<!-- VINAYA_CHAPTERS -->"


class DocumentInfo(HTMLParser):
    """Collect only the structural facts needed for navigation and validation."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: list[str] = []
        self.links: list[str] = []
        self.headings: list[tuple[int, str, str]] = []
        self._heading: tuple[int, str, list[str]] | None = None
        self.h1_count = 0
        self.table_count = 0
        self.scoped_header_count = 0
        self.header_count = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        if attributes.get("id"):
            self.ids.append(attributes["id"] or "")
        if tag in {"a", "link"} and attributes.get("href"):
            self.links.append(attributes["href"] or "")
        if tag in {"script", "img"} and attributes.get("src"):
            self.links.append(attributes["src"] or "")
        if tag in {"h1", "h2", "h3", "h4", "h5", "h6"}:
            self._heading = (int(tag[1]), attributes.get("id") or "", [])
            if tag == "h1":
                self.h1_count += 1
        if tag == "table":
            self.table_count += 1
        if tag == "th":
            self.header_count += 1
            if attributes.get("scope") in {"col", "row"}:
                self.scoped_header_count += 1

    def handle_data(self, data: str) -> None:
        if self._heading is not None:
            self._heading[2].append(data)

    def handle_endtag(self, tag: str) -> None:
        if self._heading is not None and tag == f"h{self._heading[0]}":
            level, anchor, text = self._heading
            self.headings.append((level, anchor, " ".join("".join(text).split())))
            self._heading = None


def inspect(source: str) -> DocumentInfo:
    parser = DocumentInfo()
    parser.feed(source)
    parser.close()
    return parser


def date_label(value: str) -> str:
    parsed = date.fromisoformat(value)
    return f"{parsed.day} {parsed.strftime('%B')} {parsed.year}"


def visible_text(value: str) -> str:
    """Escape metadata text and mark the Pāli terms that occur in its labels."""
    return re.sub(r"\b(Samādhi|samādhi|Jhāna|jhāna|Pātimokkha)\b",
                  r'<span lang="pi">\1</span>', escape(value))


def href_link(href: str, label: str, *, current: bool = False, lang: str = "") -> str:
    current_attribute = ' aria-current="page"' if current else ""
    text = escape(label) if lang else visible_text(label)
    if lang:
        text = f'<span lang="{escape(lang, quote=True)}">{text}</span>'
    return f'<a href="{escape(href, quote=True)}"{current_attribute}>{text}</a>'


def chapter_selector(study: dict, page: dict, number: int) -> str:
    rows = []
    for chapter in study["chapters"]:
        link = href_link(chapter["path"], chapter["title"], current=chapter["key"] == page["key"])
        rows.append(f"        <li>{link}</li>")
    overview = href_link(study["overview_path"], "Study overview")
    return f'''<details class="vinaya-chapters" data-no-pali-lookup>
  <summary>Study chapters <span class="vinaya-position">Chapter {number} of {len(study['chapters'])}</span></summary>
  <nav aria-label="Chapters of Vinaya and Ethical Purification">
    <p>{overview}</p>
    <ol>
{chr(10).join(rows)}
    </ol>
  </nav>
</details>'''


def chapter_directory(study: dict) -> str:
    rows = []
    for chapter in study["chapters"]:
        link = href_link(chapter["path"], chapter["title"])
        rows.append(f'''  <li>
    <h3>{link}</h3>
    <p>{visible_text(chapter['summary'])}</p>
  </li>''')
    return '<ol class="vinaya-chapter-list">\n' + "\n".join(rows) + "\n</ol>"


def chapter_tail(study: dict, page: dict) -> str:
    connections = []
    for connection in page["connections"]:
        link = href_link(connection["href"], connection["label"], lang=connection.get("lang", ""))
        connections.append(f"    <li>{link} — {visible_text(connection['description'])}</li>")
    record = href_link(page.get("scope_record", study["scope_record"]), "source-context record")
    published = page.get("published", study["published"])
    reviewed = page.get("reviewed", study["reports_reviewed"])
    if "reviewed" in page:
        history = f'This chapter’s bounded source review was completed on <time datetime="{reviewed}">{date_label(reviewed)}</time>; web publication was prepared on <time datetime="{published}">{date_label(published)}</time>. It is not a new complete-corpus review.'
    else:
        history = f'The underlying comparative reports were reviewed on <time datetime="{reviewed}">{date_label(reviewed)}</time>. This chapter was prepared for web publication on <time datetime="{published}">{date_label(published)}</time>; reorganization is not a new complete-corpus review.'
    return f'''<section class="ts-section study-part vinaya-source-notes" aria-labelledby="sources-and-scope">
  <h2 id="sources-and-scope">Sources and scope</h2>
  <p>{visible_text(page['scope'])}</p>
  <p>{history} Primary-source links and passage locators are retained above. See the {record} for coverage and qualifications.</p>
</section>
<section class="ts-section study-part vinaya-connections" aria-labelledby="connections">
  <h2 id="connections">Connections</h2>
  <ul>
{chr(10).join(connections)}
  </ul>
</section>'''


def reading_nav(headings: list[tuple[int, str, str]]) -> str:
    links = [f'  <a href="#{escape(anchor, quote=True)}">{escape(text)}</a>'
             for level, anchor, text in headings if level == 2]
    return '<nav class="ts-reading-nav" aria-label="On this page" data-no-pali-lookup>\n' + "\n".join(links) + "\n</nav>"


def pagination(study: dict, number: int) -> str:
    if number == 0:
        previous = None
        following = study["chapters"][0]
    else:
        previous = study["overview"] if number == 1 else study["chapters"][number - 2]
        following = study["chapters"][number] if number < len(study["chapters"]) else None
    links = []
    if previous:
        label = "Study overview" if number == 1 else previous["title"]
        links.append(f'''  <a href="{escape(previous['path'], quote=True)}" rel="prev">
    <span class="vinaya-direction">Previous</span><span>{visible_text(label)}</span>
  </a>''')
    if following:
        links.append(f'''  <a href="{escape(following['path'], quote=True)}" rel="next" class="vinaya-next">
    <span class="vinaya-direction">{'Begin the study' if number == 0 else 'Next'}</span><span>{visible_text(following['title'])}</span>
  </a>''')
    elif number:
        links.append(f'''  <a href="{escape(study['overview_path'], quote=True)}" class="vinaya-next">
    <span class="vinaya-direction">Return to</span><span>Study overview</span>
  </a>''')
    return '<nav class="vinaya-pagination" aria-label="Study reading order" data-no-pali-lookup>\n' + "\n".join(links) + "\n</nav>"


def render(study: dict, page: dict, number: int) -> str:
    fragment_path = (STUDY_DIR / "content" / page["fragment"]).resolve()
    if fragment_path.parent != (STUDY_DIR / "content").resolve():
        raise ValueError(f"Fragment must be directly inside content/: {fragment_path}")
    content = fragment_path.read_text(encoding="utf-8").strip()
    fragment_info = inspect(content)
    if fragment_info.h1_count:
        raise ValueError(f"The fragment must not duplicate the page h1: {fragment_path}")
    if number == 0:
        if content.count(CHAPTER_MARKER) != 1:
            raise ValueError("The overview must contain exactly one VINAYA_CHAPTERS marker.")
        content = content.replace(CHAPTER_MARKER, chapter_directory(study))
    else:
        if any(anchor in {"sources-and-scope", "connections"} for _, anchor, _ in fragment_info.headings):
            raise ValueError(f"Sources and connections belong in metadata for chapter {number}.")
        content += "\n" + chapter_tail(study, page)
    info = inspect(content)
    if any(not anchor for level, anchor, _ in info.headings if level == 2):
        raise ValueError(f"Every h2 needs a stable id: {fragment_path}")
    title = page["title"] + (f" — {study['title']}" if number else "") + " — Early Buddhism Studies"
    back_path = study["overview_path"] if number else "/thematic-studies.html"
    back_label = study["title"] if number else "Thematic Studies"
    chapter_details = chapter_selector(study, page, number) + "\n" if number else ""
    position = f"Chapter {number} of {len(study['chapters'])}" if number else "Comparative thematic study"
    published = page.get("published", study["published"])
    reviewed = page.get("reviewed", study["reports_reviewed"])
    review_label = "Bounded source review" if "reviewed" in page else "Underlying reports reviewed"
    return f'''<!doctype html>
<!-- Generated by scripts/build-vinaya-study.py. Edit themes/vinaya/content/ and study.json. -->
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(title)}</title>
  <meta name="description" content="{escape(page['description'], quote=True)}">
  <link rel="stylesheet" href="/assets/branches-v1.css?v=round-bodhi">
  <link rel="stylesheet" href="/assets/style.css?v=editorial-3">
  <link rel="stylesheet" href="/assets/text-studies.css?v=2">
  <link rel="stylesheet" href="/assets/sutta-study.css?v=2">
  <link rel="stylesheet" href="/assets/vinaya-study.css?v=1">
  <link rel="stylesheet" href="/assets/thematic-reader.css?v=1">
</head>
<body class="text-studies-page sutta-study-page vinaya-study" data-branch="lotus" data-theme-study="{escape(study['overview_path'], quote=True)}">
  <a class="vinaya-skip-link" href="#main-content">Skip to study</a>
  <header>EARLY BUDDHISM STUDIES</header>
  <main id="main-content" class="text-studies-shell ebs-thematic-reader">
    <a class="ts-back" href="{escape(back_path, quote=True)}">← {escape(back_label)}</a>
    <section class="ts-hero" aria-labelledby="study-title">
      <div class="ts-kicker">Thematic Studies · Vinaya and ethical cultivation</div>
      <h1 id="study-title">{visible_text(page['title'])}</h1>
      <p class="ts-lead">{visible_text(page['lead'])}</p>
      <p class="ts-status">{position} · Published <time datetime="{published}">{date_label(published)}</time> · {review_label} <time datetime="{reviewed}">{date_label(reviewed)}</time></p>
    </section>
{chapter_details}{reading_nav(info.headings)}
{content}
{pagination(study, number)}
    <footer class="ts-foot">EARLY BUDDHISM STUDIES</footer>
  </main>
  <script type="module" src="/assets/study-account.js?v=workspace-shortcut-29"></script>
  <script defer src="/assets/site-breadcrumb.js?v=workspace-shortcut-29"></script>
  <script defer src="/assets/site-navigation.js?v=workspace-shortcut-29"></script>
  <script defer src="/assets/thematic-reader.js?v=1"></script>
</body>
</html>
'''


def validate(pages: dict[Path, str], *, links: bool = True) -> list[str]:
    errors = []
    cache: dict[Path, DocumentInfo] = {}
    titles = []
    for path, source in pages.items():
        info = inspect(source)
        cache[path] = info
        repeated = [anchor for anchor, count in Counter(info.ids).items() if count > 1]
        if repeated:
            errors.append(f"{path.relative_to(ROOT)}: duplicate ids: {', '.join(repeated)}")
        if info.h1_count != 1:
            errors.append(f"{path.relative_to(ROOT)}: expected one h1, found {info.h1_count}")
        titles.extend(text for level, _, text in info.headings if level == 1)
        if info.header_count != info.scoped_header_count:
            errors.append(f"{path.relative_to(ROOT)}: table header without scope")
    if len(set(titles)) != len(titles):
        errors.append("The generated pages do not have unique h1 titles.")
    if not links:
        return sorted(set(errors))
    for path, source in pages.items():
        for href in inspect(source).links:
            parts = urlsplit(href)
            if parts.scheme or parts.netloc:
                continue
            target = ((ROOT / unquote(parts.path).lstrip("/")) if parts.path.startswith("/")
                      else (path.parent / unquote(parts.path)) if parts.path else path).resolve()
            if not target.is_relative_to(ROOT):
                errors.append(f"{path.relative_to(ROOT)}: local link leaves repository: {href}")
                continue
            if target.is_dir():
                target /= "index.html"
            if target not in pages and not target.exists():
                errors.append(f"{path.relative_to(ROOT)}: missing local target: {href}")
                continue
            if parts.fragment and target.suffix == ".html":
                if target not in cache:
                    cache[target] = inspect(target.read_text(encoding="utf-8"))
                if unquote(parts.fragment) not in cache[target].ids:
                    errors.append(f"{path.relative_to(ROOT)}: missing local fragment: {href}")
    return sorted(set(errors))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check generated pages without changing files.")
    parser.add_argument("--skip-links", action="store_true", help="Build during integration before related pages receive their new anchors.")
    options = parser.parse_args()
    study = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if not study["chapters"]:
        raise ValueError("This study must have at least one chapter.")
    ordered = [study["overview"], *study["chapters"]]
    if len({page["key"] for page in ordered}) != len(ordered):
        raise ValueError("Duplicate page keys in study.json.")
    if len({page["path"] for page in ordered}) != len(ordered):
        raise ValueError("Duplicate output paths in study.json.")
    pages = {}
    for number, page in enumerate(ordered):
        path = (ROOT / page["path"].lstrip("/")).resolve()
        if path != ROOT / "vinaya-ethical-purification.html" and path.parent != STUDY_DIR:
            raise ValueError(f"Output is outside the Vinaya study: {path}")
        pages[path] = render(study, page, number)
    errors = validate(pages, links=not options.skip_links)
    for path, source in pages.items():
        if options.check:
            if not path.exists() or path.read_text(encoding="utf-8") != source:
                errors.append(f"{path.relative_to(ROOT)}: generated page is out of date")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(source, encoding="utf-8")
            print(f"Built {path.relative_to(ROOT)}")
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    mode = "Checked" if options.check else "Built"
    suffix = "; local links not checked" if options.skip_links else "; local links and ids verified"
    print(f"{mode} {len(pages)} complete pages{suffix}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
