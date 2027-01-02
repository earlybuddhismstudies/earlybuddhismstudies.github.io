#!/usr/bin/env python3
"""Replay a formal (not semantic) audit of exact mnemonic-label candidates in the Derge Vinaya."""
import argparse, bisect, collections, hashlib, json, re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PIN="ac7a080e3910255247c6846a684bcab21698449e"
LABELS={"sdom la":"སྡོམ་ལ།","sdom ni":"སྡོམ་ནི།","mdor na":"མདོར་ན།","bsdus pa'i mdo sde":"བསྡུས་པའི་མདོ་སྡེ།","sdom ste":"སྡོམ་སྟེ།"}
OLD=("sdom la","sdom ni")
def inventory(directory, prior):
    rows=[]; tag=None; chapter=None
    for v in prior["volumes"]:
        n=v["volume"];raw=(directory/v["file"]).read_bytes()
        assert hashlib.sha256(raw).hexdigest()==v["sha256"]
        original=raw.decode("utf-8-sig").splitlines()
        lines=[re.sub(r"\[[^\]]+\]","",l) for l in original]
        offsets=[0]; locs=[];loc=None
        for line,l in zip(original,lines):
            m=re.match(r"\[([0-9]+[ab](?:\.[0-9]+)?)\]",line)
            if m:loc=m.group(1)
            locs.append(loc);offsets.append(offsets[-1]+len(l))
        joined="".join(lines)
        tags=[(m.start(),m.group(1)) for m in re.finditer(r"\{(T[0-9]+[a-z]?(?:-[0-9]+)?)\}",joined)]
        pos=0
        matches=sorted((m.start(),k,m.end()) for k,s in LABELS.items() for m in re.finditer(re.escape(s),joined))
        def set_tag(t):
            nonlocal tag,chapter
            if "-" in t:chapter=t
            else:tag=t;chapter=None
        for a,k,b in matches:
            while pos<len(tags) and tags[pos][0]<a:
                set_tag(tags[pos][1]);pos+=1
            i=bisect.bisect_right(offsets,a)-1;line=i+1
            prefix=re.sub(r"\{[^}]+\}","",joined[max(0,a-500):a]).rsplit("།",1)[-1].strip()
            tail=re.sub(r"\{[^}]+\}","",joined[b:b+650])
            clauses=[re.sub(r"\s+","",x) for x in tail.split("།") if x.strip()][:8]
            syllables=[len([s for s in re.split("[་༌]",x) if s]) for x in clauses]
            disposition="pre-ending-list-candidate"
            if n==11 and line in (5298,5300,5305):disposition="post-ending-quoted-reference"
            if n==13 and line==4947:disposition="post-ending-editorial-summary"
            if prefix.endswith("བར་") or prefix.endswith("བར་གྱི་"):form="explicit-intermediate"
            elif "སྤྱི་" in prefix or "སྤྱིའི་" in prefix:form="explicit-general"
            elif "བསྡུས་པའི་" in prefix or k=="bsdus pa'i mdo sde":form="explicit-condensed"
            elif prefix:form="named-scope"
            elif k=="mdor na":form="summary-formula"
            else:form="unqualified"
            row=dict(id=f"{n:02d}:{line}:{a-offsets[i]}",v=n,l=line,o=a-offsets[i],f=locs[i],label=k,text=tag,chapter=chapter,qualifier=prefix,form=form,disposition=disposition,opening_tsheg_units=syllables[:4],opening_four_clause_sha256=hashlib.sha256("།".join(clauses[:4]).encode()).hexdigest())
            rows.append(row)
        while pos<len(tags):
            set_tag(tags[pos][1]);pos+=1
    old={(r["v"],r["l"],r["o"],r["f"],r["label"]) for r in rows if r["label"] in OLD}
    expected={(v["volume"],h["source_line"],h["character_offset"],h["folio_line"],h["label"]) for v in prior["volumes"] for h in v["hits"]}
    assert len(expected)==500 and expected < old and old-expected=={(9,190,205,"13a.7","sdom la"),(10,3760,196,"236b.1","sdom ni")}
    assert len(rows)==len(set(r['id'] for r in rows))==948
    return rows
def stats(rows):
    counts=collections.Counter(r["label"] for r in rows);per_text={}
    for r in rows:
        a=per_text.setdefault(r["text"],{"original_labels":0,"additional_labels":0,"pre_ending_candidates":0,"post_ending_references":0,"post_ending_summaries":0})
        a["original_labels" if r["label"] in OLD else "additional_labels"]+=1
        a[{"pre-ending-list-candidate":"pre_ending_candidates","post-ending-quoted-reference":"post_ending_references","post-ending-editorial-summary":"post_ending_summaries"}[r["disposition"]]]+=1
    groups=collections.defaultdict(list)
    for r in rows:
        if r["label"] in OLD and r["disposition"]=="pre-ending-list-candidate":groups[r["opening_four_clause_sha256"]].append(r["id"])
    duplicate=[v for v in groups.values() if len(v)>1]
    return {"label_counts":dict(counts),"by_text_tag":per_text,"dispositions":dict(collections.Counter(r["disposition"] for r in rows)),"original_four_clause_repeat_groups":duplicate,"original_four_clause_repeat_hit_count":sum(map(len,duplicate))}
def validate_diagnostics(directory):
    data={n:(directory/f"{n:03d}-tagged.txt").read_text(encoding="utf-8-sig").splitlines() for n in [9,10,11,12,13]}
    checks=[(9,190,192,["སྤྱི་སྡོམ་","ལ། བརྫུན་དང་ས་བོན"]),(10,3760,3761,["སྡོམ་","ནི། རོ་ནི་བསྲེག་པར"]),
            (11,5293,5306,["ལོཙྪ་བ་མང་པོས","བམ་པོ་བཅུ་གཉིས","སྡོམ་ཚིག་ཡིག་ཚར་གཉིས"]),
            (11,1214,1215,["སྡོམ་ནི། ང་ཡང་སྨན་གྱིས་དེ་བཞིན་ནོ"]),
            (11,2736,2737,["བསྡུས་པའི་མདོ་སྡེ།","བཀུར་སྟི་བྲི","མདོར་ན།"]),
            (11,4105,4106,["བར་སྡོམ་ནི།","ཙ་པ་ལ་དང་ཚེ་ཡི"]),
            (12,3,4,["སྡོམ་ལ།","ལམ་གསུམ","ཕག་མོ"]),
            (12,1434,1455,["ཞུ་བ་མ་རྫོགས་པ","ཞུ་བ་རྫོགས་པ","ཁ་ཆེ་བའི་དགེ་སློང"]),
            (12,1456,1457,["{T7a}","མདོར་ན།","ལམ་གསུམ","ཕག་མོ"]),
            (13,4945,4947,["འདུལ་བ་གཞུང་དམ་པ་རྫོགས","སྤྱིའི་སྡོམ་ལ།"])]
    for n,start,end,terms in checks:
        text=" ".join(data[n][start-1:end])
        assert all(t in text for t in terms),(n,start,terms)
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--source-dir",type=Path,required=True);p.add_argument("--record",type=Path,default=ROOT/"_collections/uddana-derge-variants-20270102.json")
    args=p.parse_args()
    prior=json.loads((ROOT/"_collections/uddana-derge-vinaya-review-20270101.json").read_text())
    rows=inventory(args.source_dir,prior);validate_diagnostics(args.source_dir);d=json.loads(args.record.read_text())
    assert rows==d["rows"] and stats(rows)==d["counts"]
    print("Verified 948 exact-formula candidates, prior register, source hashes and ten diagnostic windows.")
