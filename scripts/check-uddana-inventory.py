#!/usr/bin/env python3
"""Replay the bounded T 99/T 100 verse-element candidate inventory.

Uses the preceding EBS uddāna checkpoint's verified CBETA pins. No external
retrieval, no new corpus engine, and no raw text in the output.
"""
import argparse
import collections
import json
import re
import runpy
import xml.etree.ElementTree as ET
from pathlib import Path

helpers = runpy.run_path(str(Path(__file__).with_name("check-uddana.py")))
PINS, verify, tag, content = (helpers[k] for k in ("PINS", "verify", "tag", "content"))
XML_ID = "{http://www.w3.org/XML/1998/namespace}id"
CLOSING = re.compile(r"歡喜奉行|歡喜隨喜|歡喜而去|頂禮而去|歡喜奉持|歡喜受持|歡喜作禮|歡喜信受|歡喜，奉行|歡喜而退|歡喜信行|歡喜修行")
LABEL = re.compile("優陀那|嗢柁南|嗢拕南|嗢陀南|嗢柁喃|鬱陀那|欝陀那|攝頌|攝曰|攝偈")
# Bounded human-reviewed classifications. The other detected elements were
# inspected as topic/name lists; individual catchword alignment is unfinished.
EXCLUDED = {"lgT02p001601": "embedded doctrinal verse in SĀ 64"}

def scan(path, name):
    verify(path, PINS[name])
    body = next(e for e in ET.parse(path).getroot().iter() if tag(e) == "body")
    scrolls, parents, scroll = {}, {}, None
    elements = list(body.iter())
    for e in elements:
        if tag(e) == "milestone" and e.get("unit") == "juan":
            scroll = int(e.get("n"))
        scrolls[e] = scroll
        parents.update({child: e for child in e})
    def discourse(e):
        while e in parents:
            e = parents[e]
            m = next((x for x in e if tag(x) == "mulu" and x.get("type") == "經"), None)
            if m is not None and content(m).isdigit():
                return int(content(m))
        return None
    total=0
    candidates=[]
    labels=[]
    for e in elements:
        t=tag(e)
        if t in ("p","lg","head") and LABEL.search(content(e)):
            labels.append({"xml_id":e.get(XML_ID), "element":t, "scroll":scrolls[e], "numbered_discourse":discourse(e)})
        if t != "lg":
            continue
        total += 1
        children=list(parents[e])
        i=children.index(e)
        prev=next((x for x in reversed(children[:i]) if tag(x) in ("p","lg","head","div")),None)
        nxt=next((x for x in children[i+1:] if tag(x) in ("p","lg","head","div")),None)
        val=content(e)
        unquoted=not val.startswith(("「","『","“"))
        after_closing=(prev is not None and tag(prev)=="p" and bool(CLOSING.search(re.sub(r"\s+","",content(prev)))))
        if not (unquoted or after_closing):
            continue
        loc=e.get(XML_ID)
        candidates.append({"xml_id":loc,"scroll":scrolls[e],"numbered_discourse":discourse(e),
            "unquoted":unquoted,"immediately_after_recognizable_closing":after_closing,
            "next_text_element":tag(nxt) if nxt is not None else None,
            "classification":EXCLUDED.get(loc,"recitation-list candidate; catchword concordance incomplete")})
    included=[r for r in candidates if r["xml_id"] not in EXCLUDED]
    groups=collections.defaultdict(list)
    for r in included:groups[(r["scroll"], r["numbered_discourse"])].append(r["xml_id"])
    return {"source_sha256":PINS[name],"verse_elements":total,"heuristic_candidates":len(candidates),
            "reviewed_list_elements":len(included),"provisional_list_locations":len(groups),
            "candidates":candidates,"grouped_locations":[{"scroll":s,"numbered_discourse":d,"xml_ids":ids} for (s,d),ids in groups.items()],
            "label_pattern_locations":labels}

def map_windows(rows, prefix, index):
    """Metadata-only comparison; do not infer missing boundaries or parallels."""
    windows=[]
    previous=0
    for row in rows["grouped_locations"]:
        end=row["numbered_discourse"]
        size=end-previous
        window={"first_id":previous+1,"last_id":end,"received_numbered_units":size}
        if size <= 15:
            group_counts=collections.Counter()
            linked=0
            for number in range(previous+1,end+1):
                uid=f"{prefix}{number}"
                groups=set()
                for source,relation,target in index.get(uid,[]):
                    if relation != "full":
                        continue
                    other=target if source==uid else source if target==uid else None
                    match=re.fullmatch(r"sn(\d+)\.\d+", other or "")
                    if match:
                        groups.add(int(match.group(1)))
                linked+=bool(groups)
                group_counts.update(groups)
            window.update({"exact_full_linked_chinese_ids":linked,
                           "sn_groups":dict(sorted(group_counts.items()))})
        else:
            window["status"]="long interval; do not infer one recitation unit"
        previous=end
        windows.append(window)
    return windows

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--t99",type=Path,required=True)
    p.add_argument("--t100",type=Path,required=True)
    p.add_argument("--parallel-index",type=Path)
    a=p.parse_args()
    result={"t99":scan(a.t99,"t99"),"t100":scan(a.t100,"t100"),"limits":"This is a verse-element inventory of two pinned received XML editions, not a census of all surviving uddānas. Lists in prose elements, quoted lists, other orthography and lost/unrepresented summaries may escape the heuristic. A group is defined only by common received location, not a recovered ancient boundary. Reviewed list form does not equal full catchword collation."}
    if a.parallel_index:
        verify(a.parallel_index,"57b3e526e83741cf3281b6244ae33d0e1e89344f905846f3737903a3e5d37d5f")
        parallel=json.loads(a.parallel_index.read_text())
        assert parallel["commit"]=="9bb38e61575182ffecc36158a3a49655cdc4a6c5"
        result["window_mapping"]={
            "parallel_commit":parallel["commit"],
            "scope":"Received numbered IDs between successive candidate endpoints (first starts at ID 1); only windows of at most 15 IDs compared. These are exploratory intervals, not confirmed recitation units. Only deduplicated full exact numeric SN links included; counts may overlap; no inference from nonlinks.",
            "t99":map_windows(result["t99"],"sa",parallel["index"]),
            "t100":map_windows(result["t100"],"sa-2.",parallel["index"]),
        }
    print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=="__main__": main()
