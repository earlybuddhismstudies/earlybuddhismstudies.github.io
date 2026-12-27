#!/usr/bin/env python3
"""Refresh shared source-passage entry points; no article content changes.
Run after a source-passage presentation revision. Concept template sync
may replace these tokens with its own content-derived version afterwards."""
import argparse
import re
from pathlib import Path
import hashlib

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument("--apply",action="store_true")
parser.add_argument("--version",default=None)
args=parser.parse_args()
version=args.version or "source-passages-"+hashlib.sha256(b"".join((root/"assets"/f).read_bytes() for f in ("source-passages.css","source-passages.js"))).hexdigest()[:12]
if not re.fullmatch(r"[a-zA-Z0-9._-]+",version):
    raise SystemExit("Invalid version token")
original=re.compile(r'<(?:blockquote|p|div)\b[^>]*lang=["\'](?:pi|pli)(?:-|["\'])',re.I)
quote=re.compile(r'<blockquote\b|class=["\'][^"\']*(?:source-passage|source-quote|research-quotation|ts-quote|w-quote|lay-quote)',re.I)
entry=re.compile(r'(<script\b[^>]*\bsrc=["\']/assets/(?:site-navigation|pali-shell)\.js)(?:\?[^"\']*)?(["\'])',re.I)
changed=[]
for path in sorted(root.rglob("*.html")):
    rel=path.relative_to(root)
    if any(p.startswith((".", "_")) for p in rel.parts) or rel.parts[0] in {"assets","scripts"} or "preview" in path.stem:
        continue
    if rel.parts[:2] in {("pali","pericopes"),("pali","study"),("pali","inflections")}:
        continue
    old=path.read_bytes().decode("utf-8")
    if not (original.search(old) and quote.search(old)):
        continue
    new=entry.sub(lambda m:m[1]+"?v="+version+m[2],old)
    if new!=old:
        assert entry.sub(lambda m:m[1]+m[2],old)==entry.sub(lambda m:m[1]+m[2],new)
        changed.append(str(rel))
        if args.apply:
            path.write_bytes(new.encode("utf-8"))
print(f"{len(changed)} source-passage entry points "+("updated" if args.apply else "would update"))
for path in changed:
    print(path)
