"""Read-only static audit of the shared EBS Research & Feedback entrypoint."""
from __future__ import annotations

import argparse
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

TARGET = "assets/research-feedback.mjs"
IMPORT = re.compile(r"""\b(?:import\s*\(\s*|import\s+|from\s+)['"]([^'"]+)['"]""")

class Document(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.full = False
        self.redirect = False
        self.scripts = []
        self.inline = []
        self.in_script = False

    def handle_decl(self, decl):
        if decl.lower().startswith("doctype html"):
            self.full = True

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in {"html", "head", "body"}:
            self.full = True
        if tag == "meta" and (attrs.get("http-equiv") or "").lower() == "refresh":
            self.redirect = bool(re.search(r"\burl\s*=", attrs.get("content") or "", re.I))
        if tag == "script":
            if attrs.get("src"):
                self.scripts.append(attrs["src"])
            self.in_script = not attrs.get("src") and (attrs.get("type") or "").lower() in {"", "module", "text/javascript", "application/javascript"}

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_script = False

    def handle_data(self, data):
        if self.in_script:
            self.inline.append(data)

def local_path(root, source, href):
    try:
        split = urlsplit(href)
    except ValueError:
        return None
    if split.scheme or split.netloc or not split.path:
        return None
    path = unquote(split.path)
    result = (root / path.lstrip("/") if path.startswith("/") else source.parent / path).resolve()
    if not result.is_relative_to(root) or result.suffix not in {".js", ".mjs"}:
        return None
    return result

def audit(root, target_path=TARGET):
    root = root.resolve()
    target = root / target_path
    graph = {}
    def reaches(start):
        pending = list(start)
        seen = set()
        while pending:
            p = pending.pop()
            if p is None or p in seen:
                continue
            seen.add(p)
            if p == target and p.is_file():
                return True
            if p not in graph:
                graph[p] = [local_path(root, p, x) for x in IMPORT.findall(p.read_text(encoding="utf-8", errors="replace"))] if p.is_file() else []
            pending.extend(graph[p])
        return False

    report = {"covered": [], "missing": [], "fragments": [], "redirects": [], "non_site": [], "private_shells": []}
    for path in sorted(root.rglob("*.html")):
        name = path.relative_to(root).as_posix()
        if name.split("/")[0] in {".git", ".github", "scripts"}:
            report["non_site"].append(name)
            continue
        doc = Document()
        doc.feed(path.read_text(encoding="utf-8", errors="replace"))
        if not doc.full:
            report["fragments"].append(name)
            continue
        if doc.redirect:
            report["redirects"].append(name)
            continue
        starts = doc.scripts + [x for script in doc.inline for x in IMPORT.findall(script)]
        # The isolated, encrypted owner workspace must never mount public
        # selection capture, feedback, or its bundled reader integrations.
        # This is an exact-path exception, not an exemption for public studies.
        if name == "owner-workspace.html":
            report["missing" if reaches(local_path(root, path, src) for src in starts) else "private_shells"].append(name)
            continue
        report["covered" if reaches(local_path(root, path, src) for src in starts) else "missing"].append(name)
    return report

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--output", type=Path, default=Path("community-feedback-coverage.json"))
    parser.add_argument("--target", default=TARGET, help="Local script whose coverage is checked")
    args = parser.parse_args()
    report = audit(args.root, args.target)
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print(" | ".join(f"{key}: {len(value)}" for key,value in report.items()))
    if report["missing"]:
        print(f"Missing shared entrypoint {args.target}:")
        for page in report["missing"]:
            print("  "+page)
        return 1
    return 0

if __name__ == "__main__":
    raise SystemExit(main())

