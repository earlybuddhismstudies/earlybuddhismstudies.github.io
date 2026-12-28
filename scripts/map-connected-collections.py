#!/usr/bin/env python3
"""Compare the order of connected collections using the EBS pinned index and CBETA scroll boundaries.

Counts are unique numeric sutta IDs or same-SN-group range endpoints, not independently
validated parallels or numbers of separate historical texts. No model or network call.
"""
import argparse, collections, hashlib, json, re, statistics, xml.etree.ElementTree as ET
from pathlib import Path

SA = {"sa": re.compile(r"sa\d+"), "sa-2": re.compile(r"sa-2\.\d+")}
SN = re.compile(r"sn(\d+)\.\d+(?:-\d+)?")
XML_ID = "{http://www.w3.org/XML/1998/namespace}id"

def sha256(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def source_map(catalog, collection, path):
    actual = sha256(path)
    juan = None
    paragraphs = {}
    for e in ET.parse(path).getroot().iter():
        tag = e.tag.split("}")[-1]
        if tag == "milestone" and e.get("unit") == "juan":
            juan = int(e.get("n"))
        if tag == "p" and e.get(XML_ID):
            paragraphs[e.get(XML_ID)] = juan
    mapping, skipped = {}, []
    for uid, docs in catalog["documents"].items():
        if not SA[collection].fullmatch(uid):
            continue
        records = [d for d in docs if d.get("source") == "cbeta" and d.get("collection") == collection]
        if not records:
            skipped.append(uid)
            continue
        assert all(r["sha256"] == actual for r in records), "CBETA checksum differs from pinned catalogue"
        ids = {paragraphs.get(pid) for r in records for pid in r["paragraph_ids"]}
        if len(ids) != 1 or None in ids:
            skipped.append(uid)
            continue
        mapping[uid] = ids.pop()
    return actual, mapping, sorted(skipped)

def relation_pairs(index, collection):
    full, resembling = set(), set()
    for a, entries in index["index"].items():
        for b, kind, _ in entries:
            if kind not in ("full", "resembling"):
                continue
            if SA[collection].fullmatch(a) and SN.fullmatch(b):
                s, n = a, b
            elif SA[collection].fullmatch(b) and SN.fullmatch(a):
                s, n = b, a
            else:
                continue
            (full if kind == "full" else resembling).add((s, n))
    return full, resembling

def summarize(mapping, full, resembling):
    matched = {p for p in full if p[0] in mapping}
    exact = {p for p in matched if "-" not in p[1]}
    groups = collections.defaultdict(set)
    for s, n in matched:
        groups[s].add(int(SN.fullmatch(n).group(1)))
    exact_ids = {s for s, _ in exact}
    resemblance = {p for p in resembling if p[0] in mapping}
    rows = []
    for j in sorted(set(mapping.values())):
        sa_ids = sorted((s for s, k in mapping.items() if k == j),
                        key=lambda s: int(re.search(r"\d+$", s).group()))
        counts = collections.Counter(g for s in sa_ids for g in groups.get(s, ()))
        rows.append({
            "juan": j,
            "first": sa_ids[0], "last": sa_ids[-1],
            "uid_count": len(sa_ids),
            "exact_sn_linked_ids": sum(s in exact_ids for s in sa_ids),
            "full_sn_linked_ids_including_ranges": sum(s in groups for s in sa_ids),
            "sn_groups": [[g, c] for g, c in sorted(counts.items(), key=lambda p: (-p[1], p[0]))],
        })
    by_group = collections.defaultdict(list)
    for row in rows:
        for group, count in row["sn_groups"]:
            by_group[group].extend([row["juan"]] * count)
    return {
        "group_summary": {str(g): {"linked_ids": len(values), "median_juan": statistics.median(values)} for g, values in sorted(by_group.items())},
        "mapped_uid_count": len(mapping),
        "exact_pairs": len(exact),
        "exact_sa_ids": len(exact_ids),
        "same_group_range_pairs": len(matched-exact),
        "full_endpoint_pairs_including_ranges": len(matched),
        "full_sa_ids_including_ranges": len(groups),
        "full_sn_groups_including_ranges": len({g for gs in groups.values() for g in gs}),
        "resembling_pairs_separate": len(resemblance),
        "resembling_sa_ids_separate": len({s for s, _ in resemblance}),
        "unmapped_full_pairs": len(full-matched),
        "scrolls": rows,
    }

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--parallel", type=Path, required=True)
    parser.add_argument("--t99", type=Path, required=True)
    parser.add_argument("--t100", type=Path, required=True)
    args = parser.parse_args()
    cat = json.loads((args.parallel/"catalog.json").read_text())
    idx = json.loads((args.parallel/"parallel-index.json").read_text())
    assert cat["relationship_commit"] == idx["commit"]
    result = {
        "schema": 1,
        "relationship_revision": idx["commit"],
        "method": "Join individual numeric SĀ/SĀ-2 IDs to CBETA paragraph IDs and actual juan milestones. Deduplicate undirected full links to SN individual IDs or within-group numeric ranges. Count SĀ IDs once per SN group even if multiple links. Resembling links excluded from the full totals.",
        "limits": "Index links are leads, not verified historical ancestry. Excludes range/fragment SĀ endpoints, cross-group ranges, mentions and other relation types. Group counts can overlap. IDs are not necessarily unique text divisions. No inference from absence.",
        "collections": {},
    }
    for coll, path in (("sa", args.t99), ("sa-2", args.t100)):
        h, mapping, skipped = source_map(cat, coll, path)
        full, resembling = relation_pairs(idx, coll)
        result["collections"][coll] = {
            "cbeta_path": "T/T02/"+path.name,
            "sha256": h, "skipped_catalogue_ids": skipped,
            **summarize(mapping, full, resembling),
        }
    print(json.dumps(result, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
