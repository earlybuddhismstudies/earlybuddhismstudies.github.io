#!/usr/bin/env python3
"""Replay the bounded EBS SN uddāna marker scan and Chinese location checks.
Inputs are local version-pinned EBS data; no network or AI calls.
Output is source locators/counts, not a text corpus.
"""
import argparse
import collections
import hashlib
import json
import sqlite3
import xml.etree.ElementTree as ET
from pathlib import Path

PINS = {
    "corpus": "582c49ef7398895282cc4578a9503bd76e3bd97bdd407822bc9d5e4505414039",
    "t99": "f3feac589d7714d819c78934b674e232a7a0bbe55d35dc4ea337487cb862019e",
    "t100": "b877128ea12518590ae0d1f1b14abea26ea7ea7e862c236fe12b7c40899d9ab5",
}
TARGETS = {
    "t99": ["lgT02p0001c2001", "lgT02p0015b0201", "lgT02p0017a2101"],
    "t100": ["lgT02p0487c0401", "lgT02p0487b2501"],
}
def verify(path, pin):
    with path.open("rb") as f:
        assert hashlib.file_digest(f, "sha256").hexdigest() == pin, f"wrong source revision: {path}"
def tag(e): return e.tag.rsplit("}", 1)[-1]
def content(e): return "".join(e.itertext()).strip()
def locations(path, targets):
    root = ET.parse(path).getroot()
    body = next(e for e in root.iter() if tag(e) == "body")
    parents = {child: e for e in body.iter() for child in e}
    out = {}
    scroll = None
    for e in body.iter():
        if tag(e) == "milestone" and e.get("unit") == "juan":
            scroll = int(e.get("n"))
        ident = e.get("{http://www.w3.org/XML/1998/namespace}id")
        if ident not in targets: continue
        p = parents[e]
        while p is not body:
            m = next((x for x in p if tag(x) == "mulu" and x.get("type") == "經"), None)
            if m is not None: break
            p = parents[p]
        assert p is not body, ident
        out[ident] = {"scroll": scroll, "numbered_discourse": int(content(m)), "xml_element": tag(e)}
    assert set(out) == set(targets)
    return out
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for k in PINS: parser.add_argument("--"+k, type=Path, required=True)
    a = parser.parse_args()
    for k, pin in PINS.items(): verify(getattr(a, k), pin)
    with sqlite3.connect("file:"+str(a.corpus.resolve())+"?mode=ro", uri=True) as db:
        rows = db.execute("SELECT ref, original FROM segments WHERE ref GLOB 'sn[0-9]*' AND lower(original) LIKE '%uddāna%' ORDER BY id").fetchall()
    result = {
        "source_sha256": PINS,
        "sn_lexical_segment_hits": len(rows),
        "exact_tassuddana_segments": sum(v.strip()=="Tassuddānaṁ" for _,v in rows),
        "forms": dict(collections.Counter(v.strip() for _,v in rows)),
        "segment_refs": [r for r,_ in rows],
        "chinese_locations": {k: locations(getattr(a,k),targets) for k,targets in TARGETS.items()},
        "limits": "Lexical segments, not a count of all mnemonic verses. Excludes Snp by ref syntax; unlabelled summaries and spelling variants may be missed. Chinese locations do not automatically classify every verse; selected examples inspected manually."
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
if __name__ == "__main__": main()
