#!/usr/bin/env python3
"""Read-only inventory of legacy Pāli block quotations needing semantic review.
Not a scholarly verification or a migration; never rewrites sources."""
from pathlib import Path
import re
from html.parser import HTMLParser
import json

class Inventory(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []
        self.originals = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = set((a.get("class") or "").split())
        if tag in {"meta","link","img","br","hr","input","source","area","wbr","col","embed","param"}:
            return
        lang = (a.get("lang") or "").split("-")[0]
        if tag in {"blockquote","p","div"} and lang in {"pi","pli"}:
            trail = self.stack
            skip = any(t == "table" or c & {"aligned-reader","ts-aligned","parallel","vocab","vocabulary","vocab-table","ps-exercise","discovery-home"} or d for t,c,d in trail)
            if not skip:
                parent = trail[-1] if trail else ("",set(),False)
                recognised = parent[0] in {"figure","blockquote"} or bool(parent[1] & {"ebs-source-passage","ts-quote","ts-source-quote","research-quotation","lay-quote","w-quote","source-passage","source-pair","quote-pair"})
                if not recognised:
                    self.originals.append({"line":self.getpos()[0],"tag":tag,"class":sorted(cls)})
        self.stack.append((tag,cls, "data-reader" in a or "data-pali-align" in a or "data-practice" in a))
    def handle_endtag(self,tag):
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                return
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        self.handle_endtag(tag)

root=Path(__file__).resolve().parents[1]
report={}
pages=0
for path in sorted(root.rglob("*.html")):
    rel=path.relative_to(root)
    if any(p.startswith((".", "_")) for p in rel.parts) or rel.parts[0] in {"assets","scripts"} or "preview" in path.stem:
        continue
    text=path.read_text(encoding="utf-8")
    if not re.search(r'lang\s*=\s*["\'](?:pi|pli)(?:-|["\'])',text,re.I):
        continue
    pages+=1
    parser=Inventory()
    parser.feed(text)
    if parser.originals:
        report[str(rel)]=parser.originals
print(json.dumps({"pages_with_pali_markup":pages,"standalone_candidates":sum(map(len,report.values())),"review_candidates":report},ensure_ascii=False,indent=2))
