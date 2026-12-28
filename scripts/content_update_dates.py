#!/usr/bin/env python3
"""Build a public date-only index from actual editorial changes in Git history.

No build time, file mtime, CSS/JS presentation hash, account activity or browser
preference is a publication date. Run in a non-shallow checkout. The index is
stable on repeated builds and after presentation-only commits.
"""
from __future__ import annotations

import argparse
from datetime import datetime
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import unicodedata
from zoneinfo import ZoneInfo
from fnmatch import fnmatch

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets/content-updates.json"
TZ = ZoneInfo("Europe/Stockholm")
EXCLUDED = {"account.html", "search.html", "owner-workspace.html"}
BLOCK = set("address article aside blockquote br caption dd details div dl dt figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section summary table tbody td th thead tr ul".split())
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
IGNORE_TAGS = {"script", "style", "template", "noscript", "svg", "canvas", "nav", "form", "button", "select", "option", "textarea"}
# Exact chrome/metadata classes: do not exclude research notes, evidence,
# original-language text, source captions or actual chapter headings.
IGNORE_CLASSES = set("""
ebs-research-note ebs-content-date ebs-link-chevron link-chevron pl-chevron
ts-kicker home-kicker discovery-kicker research-meta ts-status study-meta
research-status study-status editorial-meta ts-back faq-back home-footer
ts-foot ps-footer ps-head ps-nav wl-rail sidebar rail-desktop rail-mobile
study-tools research-tools reader-tools ebs-section-nav ts-reading-nav
vinaya-pagination vinaya-chapters pg-nav mobile-toc
""".split())
# Independent *content* data actually rendered on specific public pages.
# Deliberately don't watch CSS, renderer UI modules, search indexes, user
# progress, dictionary popovers, image registries or generated artwork.
DATA_ROUTES = {
    "assets/voices-of-awakening.js": ("/voices-of-awakening.html",),
    "assets/dhamma-knowledge-map.json": ("/dhamma-knowledge-map.html",),
    "assets/similes/register.json": ("/similes.html",),
    "pali/vocabulary/data/*.json": ("/pali/vocabulary/",),
    "pali/vocabulary/examples.json": ("/pali/vocabulary/",),
    "pali/vocabulary/mn-coverage.json": ("/pali/vocabulary/",),
    "pali/study/passages.json": ("/pali/study/",),
    "pali/study/verses.json": ("/pali/study/",),
    "pali/inflections/data/*.json": ("/pali/inflections/",),
    "pali/study/*-data.js": ("/pali/study/",),
    "pali/study/guided-lessons*.js": ("/pali/study/",),
    "pali/study/*-source-*.js": ("/pali/study/",),
    "pali/study/*-word-banks.js": ("/pali/study/",),
    "pali/study/lesson-chapter-*.js": ("/pali/study/",),
    "pali/study/lesson-exercise-*.js": ("/pali/study/",),
    "pali/study/lesson-foundation-*.js": ("/pali/study/",),
    "pali/study/reading-notes.js": ("/pali/study/",),
    "pali/study/curriculum.js": ("/pali/study/",),
    "pali/study/intermediate-workshops.js": ("/pali/study/",),
}
DATE_WORDS = re.compile(r"\b(?:last (?:content )?updated|content updated|updated|published|reviewed)\s*[:·]?\s*(?:\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{4})\b", re.I)

def public_path(path: str) -> bool:
    parts = Path(path).parts
    return (path.endswith(".html") and path not in EXCLUDED
            and not any(p.startswith((".", "_")) for p in parts)
            and not parts[0] in {"scripts", "assets", "concepts"}
            and not path.startswith("themes/vinaya/content/"))

def route_for(path: str) -> str:
    return "/" + re.sub(r"(^|/)index\.html$", r"\1", path)

def routes_for_data(path: str) -> tuple[str, ...]:
    return tuple(dict.fromkeys(r for pattern, routes in DATA_ROUTES.items()
                              if fnmatch(path, pattern) for r in routes))

def words(text: str) -> tuple[str, ...]:
    # Case, punctuation, indentation, word wrapping and markup are presentation.
    # Preserve diacritics, word order, numbers and all lexical changes, including
    # a single negation. Treat different dash/quote/arrow glyphs alike.
    text = unicodedata.normalize("NFC", text).casefold()
    return tuple(re.findall(r"[^\W_]+", text, re.UNICODE))

class ReaderText(HTMLParser):
    def __init__(self, source: str):
        super().__init__(convert_charrefs=True)
        self.stack: list[tuple[str, bool, frozenset[str]]] = []
        self.main: list[str] = []
        self.body: list[str] = []
        self.in_body = False
        self.saw_body = False
        self.saw_main = False
        self.redirect = False
        self.feed(source)
        self.close()

    def emit(self, text: str):
        if not self.in_body or any(row[1] for row in self.stack):
            return
        self.body.append(text)
        if any(tag == "main" for tag, _, _ in self.stack):
            self.main.append(text)

    def handle_starttag(self, tag, raw):
        attrs = dict(raw)
        classes = frozenset((attrs.get("class") or "").split())
        if tag == "meta" and (attrs.get("http-equiv") or "").lower() == "refresh":
            self.redirect = True
        if tag == "body":
            self.in_body = self.saw_body = True
        if tag == "main":
            self.saw_main = True
        parent_classes = self.stack[-1][2] if self.stack else frozenset()
        ignored = (tag in IGNORE_TAGS or bool(classes & IGNORE_CLASSES)
                   or (tag == "summary" and "ebs-research-detail" in parent_classes)
                   or attrs.get("role") in {"navigation", "search"}
                   or attrs.get("id") in {"ps-nav", "ebs-feedback", "ebs-feedback-launch", "ebs-back-to-top"}
                   or "data-ebs-research-note" in attrs or "data-ebs-content-date" in attrs
                   or (tag == "header" and not any(t in {"main", "article", "section"} for t, _, _ in self.stack))
                   or (tag == "footer" and not classes))
        if tag in BLOCK:
            self.emit(" ")
        if tag not in VOID:
            self.stack.append((tag, ignored, classes))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        for i in range(len(self.stack)-1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break
        if tag == "body":
            self.in_body = False
        if tag in BLOCK:
            self.emit(" ")

    def handle_data(self, data):
        self.emit(data)

    def tokens(self) -> tuple[str, ...]:
        if not self.saw_body or self.redirect:
            return ()
        text = "".join(self.main if self.saw_main else self.body)
        return words(DATE_WORDS.sub("", text))

def digest(value) -> str:
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True,
                                     separators=(",", ":")).encode()).hexdigest()

def reader_fingerprint(source: str) -> str | None:
    tokens = ReaderText(source).tokens()
    return digest(tokens) if tokens else None

# Known data-only JSON: compare semantic objects (not whitespace, generated
# timestamp, or presentation coordinates). Keep every text and source value.
DATA_META = {"updated", "generatedAt", "generated_at", "lastUpdated", "last_updated",
             "x", "y", "color", "colour", "layout", "width", "height", "image", "illustration",
             "imageAlt", "image_alt", "art", "artwork", "defaultNode"}
def canonical_data(value):
    if isinstance(value, dict):
        return {key: canonical_data(item) for key, item in value.items() if key not in DATA_META}
    if isinstance(value, list):
        return [canonical_data(item) for item in value]
    return value

# These modules own teaching data, not UI. Ignore JS comments and inter-token
# whitespace, but retain text, source locators, numbers, arrays and expressions.
JS_TOKEN = re.compile(r"""(?://[^\n]*|/\*[\s\S]*?\*/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|[\w$]+|[^\s])""")
def data_fingerprint(path: str, source: str) -> str | None:
    if not source:
        return None
    if path == "assets/voices-of-awakening.js":
        # Separate the anthology from the rendering code and art.
        match = re.search(r"\bconst\s+anthology\s*=\s*", source)
        if match:
            try:
                value, _ = json.JSONDecoder().raw_decode(source[match.end():])
                return digest(canonical_data(value))
            except ValueError:
                pass
        # Older editions may still have the equivalent JSON under another name.
        # Do not let their UI-only scripts determine the date.
        return None
    if path.endswith(".json"):
        try:
            return digest(canonical_data(json.loads(source)))
        except ValueError:
            return None
    return digest(tuple(match[1] for match in JS_TOKEN.finditer(source) if match[1]))

def git(*args: str) -> str:
    return subprocess.check_output(["git", "-C", str(ROOT), *args], text=True)

class Blobs:
    def __init__(self):
        self.process = subprocess.Popen(["git", "-C", str(ROOT), "cat-file", "--batch"],
                                        stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        self.cache: dict[tuple[str, str], str | None] = {}

    def text(self, oid: str) -> str:
        if set(oid) == {"0"}:
            return ""
        assert self.process.stdin and self.process.stdout
        self.process.stdin.write((oid + "\n").encode())
        self.process.stdin.flush()
        header = self.process.stdout.readline().decode().strip().split()
        if len(header) != 3 or header[1] != "blob":
            raise RuntimeError(f"Cannot read historical content blob {oid}: {header}")
        data = self.process.stdout.read(int(header[2]))
        assert self.process.stdout.read(1) == b"\n"
        return data.decode("utf-8", errors="replace")

    def fingerprint(self, path: str, oid: str) -> str | None:
        kind = "html" if path.endswith(".html") else ("voices" if path == "assets/voices-of-awakening.js" else Path(path).suffix)
        key = (kind, oid)
        if key not in self.cache:
            source = self.text(oid)
            self.cache[key] = reader_fingerprint(source) if kind == "html" else data_fingerprint(path, source)
        return self.cache[key]

    def close(self):
        if self.process.stdin:
            self.process.stdin.close()
        self.process.wait()
        if self.process.stdout:
            self.process.stdout.close()

def publication_date(value: str) -> str:
    return datetime.fromisoformat(value).astimezone(TZ).date().isoformat()

def previous_index(revision: str) -> tuple[str | None, dict[str, str]]:
    """Read the actual previous checked-in index, never uncommitted output."""
    try:
        index = json.loads(subprocess.check_output(["git", "-C", str(ROOT), "show", f"{revision}:assets/content-updates.json"], text=True, stderr=subprocess.DEVNULL))
    except (subprocess.CalledProcessError, ValueError):
        return None, {}
    baseline = index.get("through", "")
    if index.get("schema") != 1 or not re.fullmatch(r"[a-f0-9]{40}", baseline):
        return None, {}
    if subprocess.run(["git", "-C", str(ROOT), "merge-base", "--is-ancestor", baseline, revision],
                      stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode:
        return None, {}
    return baseline, index.get("pages", {})

def generate(revision: str = "HEAD", baseline: str | None = None,
             previous: dict[str, str] | None = None) -> dict[str, str]:
    if git("rev-parse", "--is-shallow-repository").strip() == "true":
        raise RuntimeError("Full Git history is required; do not substitute today's date.")
    tree = git("ls-tree", "-r", "--name-only", revision).splitlines()
    public = {p for p in tree if public_path(p)}
    previous = previous or {}
    dates = {route_for(p): previous[route_for(p)] for p in public if route_for(p) in previous}
    changed = (set(git("diff", "--name-only", baseline, revision, "--", "*.html", *DATA_ROUTES).splitlines())
               if baseline else public)
    # Inspect only changed or previously unclassified pages after the historical
    # backfill. Cosmetic changes on the very same content date cannot advance it.
    pages = {p for p in public if p in changed or route_for(p) not in dates}
    history_range = f"{baseline}..{revision}" if baseline else revision
    history = git("log", "--first-parent", "--diff-merges=first-parent", "--raw",
                  "--no-abbrev", "--no-renames",
                  "--format=COMMIT%x1f%H%x1f%cI%x1f%(trailers:key=EBS-Content-Date-Unchanged,valueonly,separator=%x2C)",
                  history_range, "--", "*.html", *DATA_ROUTES)
    seen_pages: set[str] = set()
    data_dates: dict[str, str] = {}
    data_routes = {r for rs in DATA_ROUTES.values() for r in rs}
    blobs = Blobs()
    when = ""
    unchanged: set[str] = set()
    try:
        # Only actual reading documents appear in the index. This removes
        # redirects and fragments even if an earlier revision was a page.
        if pages:
            for line in git("ls-tree", "-r", revision, "--", *sorted(pages)).splitlines():
                left, path = line.split("\t", 1)
                oid = left.split()[2]
                if blobs.fingerprint(path, oid) is None:
                    pages.discard(path)
                    dates.pop(route_for(path), None)
        for line in history.splitlines():
            if line.startswith("COMMIT\x1f"):
                _, _, stamp, trailer = line.split("\x1f", 3)
                when = publication_date(stamp)
                unchanged = {x.strip() for x in trailer.split(",") if x.strip()}
                continue
            if not line.startswith(":") or "\t" not in line:
                continue
            meta, path = line.split("\t", 1)
            _, _, old, new, _ = meta.split()
            route = route_for(path)
            targets = routes_for_data(path)
            valid_page = path in pages and path not in seen_pages and when > dates.get(route, "")
            valid_data = any(r not in data_dates and when > dates.get(r, "") for r in targets)
            if not (valid_page or valid_data):
                continue
            if ("*" in unchanged or path in unchanged or route in unchanged) and set(old) != {"0"}:
                continue
            before, after = blobs.fingerprint(path, old), blobs.fingerprint(path, new)
            if before == after or (valid_page and after is None):
                continue
            if valid_page:
                dates[route] = max(when, dates.get(route, ""))
                seen_pages.add(path)
            if valid_data:
                for r in targets:
                    data_dates.setdefault(r, when)
            if not baseline and len(seen_pages) == len(pages) and data_routes <= data_dates.keys():
                break
    finally:
        blobs.close()
    for route, stamp in data_dates.items():
        if route in dates:
            dates[route] = max(stamp, dates[route])
    missing = {route_for(p) for p in pages} - dates.keys()
    if missing:
        print("No defensible date for " + ", ".join(sorted(missing)))
    print(f"Content dates: {len(dates)} public reading routes; inspected {len(pages)} changed or unclassified pages")
    return dict(sorted(dates.items()))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--revision", default="HEAD")
    parser.add_argument("--rebuild", action="store_true", help="Recompute all dates from history")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    revision = git("rev-parse", args.revision).strip()
    baseline, previous = (None, {}) if args.rebuild else previous_index(revision)
    dates = generate(revision, baseline, previous)
    # A stable date map means no new commit, even if the build or the
    # underlying page was modified. Only advance the checkpoint when dates
    # themselves change; the next run always compares from the saved checkpoint.
    through = baseline if baseline and dates == previous else revision
    result = json.dumps({"schema": 1, "through": through, "pages": dates},
                        ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text() != result:
            raise SystemExit("Content date index is out of date")
    elif not OUTPUT.exists() or OUTPUT.read_text() != result:
        OUTPUT.write_text(result, encoding="utf-8")

if __name__ == "__main__":
    main()
