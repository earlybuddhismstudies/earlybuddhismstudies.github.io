#!/usr/bin/env python3
"""Regenerate the linked primary-source index without copying canonical text."""
import json
import re
from html import unescape
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
ROOT = Path(__file__).resolve().parents[1]
PAT = re.compile(r"^(?:dn|mn|sn|an|snp|dhp|ud|iti|kp|thag|thig|da|ma|sa|ea|t|up|sa-2\.)\d+(?:[.\-–]\d+[a-z]?)*[a-z]?$", re.I)
class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hrefs = []
    def handle_starttag(self, tag, attrs):
        if tag == "a":
            href = dict(attrs).get("href")
            if href:
                self.hrefs.append(href)
refs = {}
register = json.loads((ROOT / 'assets/similes/register.json').read_text(encoding='utf-8'))
archived_similes = {f"similes/{m['id']}.html" for m in register['motifs'] if m.get('selection', {}).get('status') == 'archive'}
for file in sorted(ROOT.rglob("*.html")):
    path = file.relative_to(ROOT).as_posix()
    if path in archived_similes:
        continue
    if path.startswith("concepts/") or "article-preview" in path or path in ("dhammapada-study.html", "dhammapada-vocabulary.html"):
        continue
    content = file.read_text(encoding="utf-8")
    if not re.search(r"<header\b", content, re.I):
        continue
    title = re.search(r"<title>(.*?)</title>", content, re.I | re.S)
    title = re.split(r"\s[—–|]\s", unescape(title.group(1)).strip() if title else path)[0]
    parser = Links()
    parser.feed(content)
    for href in parser.hrefs:
        url = urlsplit(href)
        if url.scheme != "https":
            continue
        if url.netloc == "suttacentral.net":
            uid = url.path.lstrip("/").split("/")[0].lower()
        elif url.netloc == "canon.pragmaticdharma.org" and url.path.startswith("/t/"):
            uid = url.path[3:].split("/")[0].lower()
        else:
            continue
        if not PAT.fullmatch(uid):
            continue
        record = refs.setdefault(uid, {"id": uid, "url": href.split("#")[0], "pages": []})
        if not any(p[0] == "/" + path for p in record["pages"]):
            # A dedicated discourse study is the most useful local destination.
            if path == f"texts/{uid}.html" or (uid == "sn36.8" and path == "texts/sn36.7.html") or (uid == "ma133" and path == "texts/mn56.html") or (uid in ("da21", "t21") and path == "texts/dn1.html") or (uid in ("da27", "t22", "ea43.7") and path == "texts/dn2.html") or (uid in ("da20", "t20") and path == "texts/dn3.html") or (uid == "da22" and path == "texts/dn4.html"):
                record["pages"].insert(0, ["/" + path, title])
                del record["pages"][4:]
            elif len(record["pages"]) < 4:
                record["pages"].append(["/" + path, title])
        if "suttacentral.net" not in record["url"] and url.netloc == "suttacentral.net":
            record["url"] = href.split("#")[0]
(ROOT / "assets/search-references.json").write_text(json.dumps(sorted(refs.values(), key=lambda x: x["id"]), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print(f"Indexed {len(refs)} cited source IDs")
