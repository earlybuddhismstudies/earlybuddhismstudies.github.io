#!/usr/bin/env python3
"""Replay the scoped Pāli aṅga occurrence scan against a verified EBS release."""
import argparse, collections, hashlib, json, re, sqlite3
from pathlib import Path
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("corpus_dir",type=Path)
args=parser.parse_args()
root=args.corpus_dir
manifest=json.loads((root/"manifest.json").read_text())
for name in ("corpus.sqlite","witnesses.sqlite"):
    with (root/name).open("rb") as f:
        actual=hashlib.file_digest(f,"sha256").hexdigest()
    if actual!=manifest["files"][name]:
        raise SystemExit(f"Manifest checksum mismatch: {name}")
source=next(v for v in manifest["collections"] if v["id"]=="pali-sutta")
db=sqlite3.connect((root/"corpus.sqlite").resolve().as_uri()+"?mode=ro",uri=True)
rows=db.execute("select ref,scope,original from segments where normalized like '%geyya%' order by ref").fetchall()
hits=[(ref,scope,t) for ref,scope,t in rows if re.search(r"\bgeyya",t,re.I)]
core=[(ref,t) for ref,scope,t in hits if scope=="core"]
groups=collections.defaultdict(list)
for ref,t in core:
    groups[ref.split(":")[0]].append(ref)
print(json.dumps({
    "revision":source["revision"],
    "manifest_files":{name:manifest["files"][name] for name in ("corpus.sqlite","witnesses.sqlite")},
    "substring_candidates":len(rows),
    "word_initial_candidates_by_scope":dict(collections.Counter(scope for _,scope,_ in hits)),
    "core_discourse_count":len(groups),
    "core_refs":dict(sorted(groups.items())),
    "explicit_abbreviation_candidates":[ref for ref,t in core if "…pe…" in t],
    "excluded_substring_candidates":[ref for ref,scope,t in rows if not re.search(r"\bgeyya",t,re.I)],
    "limits":"Lexical candidate scan, not all orthographic variants or all witnesses. Repeated segments are not independent; assess their context manually. Scope labels are technical, not historical dates."
},ensure_ascii=False,indent=2))
