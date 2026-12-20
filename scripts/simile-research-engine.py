#!/usr/bin/env python3
"""Read-only simile discovery and register validation; never auto-publish.

Usage:
 python scripts/simile-research-engine.py validate assets/similes/register.json
 python scripts/simile-research-engine.py scan INDEX.sqlite --collection mn > mn-simile-candidates.json
 python scripts/simile-research-engine.py witnesses INPUT.json > witness-candidates.json
Witness input: {"source": "...", "revision": "...", "segments":
 [{"uid":"ma178","segment":"ma178:3.1","language":"lzh","text":"..."}]}
Only appropriately licensed, versioned early-text sources may be supplied.
"""
import argparse, collections, json, pathlib, re, sqlite3, unicodedata
HERE = pathlib.Path(__file__).resolve().parent
PROFILE = json.loads((HERE / "corpus-profiles/similes.json").read_text())
PATTERNS = {
    "pi": PROFILE["patterns"],
    "lzh": {"comparison": r"譬如|猶如|猶若|如是譬|譬喻|喻者|猶如"},
    "san": {"comparison": r"\b(?:tadyathāpi|tadyathā|yathā|evam|iva|upam\w*)\b"},
    "bo": {"comparison": r"དཔེ་|ཇི་ལྟར་|དེ་བཞིན་"},
}
def normalized(text):
    return unicodedata.normalize("NFC", text.lower()).replace("ṃ", "ṁ")
def matches(text, lang):
    return {k: sorted(set(re.findall(p, normalized(text)))) for k,p in PATTERNS[lang].items()
            if re.search(p, normalized(text))}
def scan(index, collection):
    db = sqlite3.connect(pathlib.Path(index).resolve().as_uri() + "?mode=ro", uri=True)
    metadata = dict(db.execute("SELECT key,value FROM metadata"))
    result, discourses, n = [], set(), 0
    for ref, file, heading, original in db.execute(
        "SELECT ref,file,heading,original FROM segments WHERE scope='core' AND file LIKE ? ORDER BY id",
        (collection + "/%",)):
        n += 1
        discourses.add(ref.split(":")[0])
        hits = matches(original, "pi")
        if hits:
            result.append(dict(uid=ref.split(":")[0], segment=ref, file=file, language="pi",
                               heading=bool(heading), text=original, matched=hits,
                               status="candidate"))
    db.close()
    if not n:
        raise ValueError("No matching source segments")
    return dict(source="Bilara Pāli", revision=metadata["commit"], collection=collection,
                discourses_scanned=len(discourses), segments_scanned=n, candidates=result,
                limits="Markers are neither necessary nor sufficient; manual metaphor and context review required.")
def witnesses(data):
    if not data.get("source") or not data.get("revision"):
        raise ValueError("Versioned provenance required")
    result, counts, seen = [], collections.Counter(), set()
    for s in data["segments"]:
        lang=s["language"]
        if lang not in PATTERNS:
            raise ValueError("No candidate profile for " + lang)
        key=(lang,s["uid"],s["segment"])
        if key in seen:
            raise ValueError("Duplicate witness segment")
        seen.add(key)
        counts[lang]+=1
        hits=matches(s["text"],lang)
        if hits:
            result.append(dict(s,matched=hits,status="candidate"))
    return dict(source=data["source"],revision=data["revision"],segments_scanned=dict(counts),
                candidates=result,limits="Exploratory language markers, not semantic or comparative validation.")
def validate(data):
    motif_ids, occurrence_ids, witness_keys = set(),set(),set()
    included_motifs = included_occurrences = 0
    for m in data["motifs"]:
        mid=m["id"]
        if not re.fullmatch(r"[a-z0-9-]+",mid) or mid in motif_ids:
            raise ValueError("Invalid/duplicate motif ID: "+mid)
        motif_ids.add(mid)
        selection = m.get("selection", {})
        status, form = selection.get("status"), selection.get("type")
        if not selection.get("reason") or (status, form) not in {("included", "parable"), ("included", "worked-example"), ("archive", "epithet"), ("archive", "lexical"), ("archive", "rhetorical"), ("archive", "descriptive")}:
            raise ValueError("Missing or invalid editorial selection: "+mid)
        if status == "included":
            if not m.get("retelling", "").strip():
                raise ValueError("Missing source-linked retelling: "+mid)
            included_motifs += 1
            included_occurrences += len(m["occurrences"])
        if not m["topics"] or not m["occurrences"]:
            raise ValueError("Missing topic or occurrence: "+mid)
        for o in m["occurrences"]:
            if o["id"] in occurrence_ids or not o["id"].startswith(mid+"-"):
                raise ValueError("Invalid/duplicate occurrence ID: "+o["id"])
            occurrence_ids.add(o["id"])
            key=(mid,o["uid"],o["language"],o["locator"])
            if key in witness_keys:
                raise ValueError("Duplicate motif/witness/locator")
            witness_keys.add(key)
            for k in ("edition","locator","url","speaker","role","credit","variant"):
                if not o.get(k):
                    raise ValueError("Missing field: "+k)
            if o["status"] not in ("excerpt-checked","context-reviewed","parallel-reviewed"):
                raise ValueError("Candidate in public register")
            if not o["url"].startswith("https://suttacentral.net/"):
                raise ValueError("Missing canonical reference")
            if bool(o["original"])!=bool(o["translation"]):
                raise ValueError("Unpaired source/translation")
    return dict(motifs=len(motif_ids),occurrences=len(occurrence_ids),
                included_motifs=included_motifs,included_occurrences=included_occurrences,
                archived_motifs=len(motif_ids)-included_motifs,archived_occurrences=len(occurrence_ids)-included_occurrences)
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sp=parser.add_subparsers(dest="action",required=True)
    for action in ("scan","validate","witnesses"):
        p=sp.add_parser(action); p.add_argument("input")
        if action=="scan": p.add_argument("--collection",default="mn",choices=["mn","dn","sn","an","kn"])
    args=parser.parse_args()
    if args.action=="scan":
        output=scan(args.input,args.collection)
    else:
        data=json.loads(pathlib.Path(args.input).read_text(encoding="utf-8"))
        output=validate(data) if args.action=="validate" else witnesses(data)
    print(json.dumps(output,ensure_ascii=False,indent=2))
if __name__=="__main__":
    main()
