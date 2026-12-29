#!/usr/bin/env python3
"""Replay the bounded Sanskrit Vinaya electronic-edition screen (not palaeographic collation)."""
import argparse, hashlib, json, re
from collections import Counter
from pathlib import Path
from lxml import html

PIN = "9bb38e61575182ffecc36158a3a49655cdc4a6c5"
RX = re.compile(r"(?i)(?:[au]dd[āa]n|[ao]dd[āa]n|udd[āa]ṇ|odd[āa]ṇ)")
ELEMENTS = ".//p|.//h1|.//h2|.//h3|.//h4|.//h5|.//li|.//div"
def scan(source, entries):
    result=[]
    for row in entries:
        name=Path(row["path"]).name
        b=(source/name).read_bytes()
        sha=hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
        if sha!=row["sha"]:
            raise ValueError(f"{name}: Git blob mismatch")
        doc=html.fromstring(b.decode("utf-8-sig"))
        hits=0
        for e in doc.xpath("//p|//h1|//h2|//h3|//h4|//h5|//li|//div"):
            if not e.xpath(ELEMENTS):
                hits+=len(RX.findall(" ".join("".join(e.itertext()).split())))
        classes=len(doc.xpath('//*[contains(concat(" ",normalize-space(@class)," ")," uddana ")]'))
        result.append(dict(path=row["path"],sha=sha,lexical_hits=hits,uddana_class_elements=classes))
    return result
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir",type=Path,required=True)
    parser.add_argument("--record",type=Path,default=Path(__file__).resolve().parents[1]/"_collections/uddana-sanskrit-vinaya-and-blockprints-20261229.json")
    args=parser.parse_args()
    record=json.loads(args.record.read_text())
    rows=scan(args.source_dir,record["screen"]["files"])
    if rows!=record["screen"]["files"]:
        raise SystemExit("Screen differs")
    for fam in sorted({Path(r["path"]).name.split("-")[1] for r in rows}):
        rr=[r for r in rows if Path(r["path"]).name.split("-")[1]==fam]
        print(fam,len(rr),sum(r["lexical_hits"] for r in rr),sum(r["uddana_class_elements"] for r in rr))
    print("Verified",len(rows),"pinned Sanskrit electronic edition files.")
if __name__=="__main__":
    main()
