#!/usr/bin/env python3
"""Replay the exact-label screen of the pinned 13-volume Derge tagged transcription."""
import argparse,hashlib,json,re
from pathlib import Path
PIN="ac7a080e3910255247c6846a684bcab21698449e"
ROOT="https://github.com/tadhondup/derge-kangyur/blob/"+PIN+"/derge-kangyur-tags/"
LABELS={"sdom la":"སྡོམ་ལ།","sdom ni":"སྡོམ་ནི།"}
def inventory(directory):
    volumes=[]
    for num in range(1,14):
        name=f"{num:03d}-tagged.txt"
        raw=(directory/name).read_bytes()
        lines=raw.decode("utf-8-sig").splitlines()
        hits=[]; tags=[]; counts={k:0 for k in LABELS}; loc=None
        for line_num,line in enumerate(lines,1):
            m=re.match(r"\[([0-9]+[ab](?:\.[0-9]+)?)\]",line)
            if m: loc=m.group(1)
            for tag in re.findall(r"\{(T1-[0-9]+)\}",line):
                tags.append({"tag":tag,"folio_line":loc,"source_line":line_num})
            clean=re.sub(r"\[[^\]]+\]","",line)
            for kind,pattern in LABELS.items():
                for match in re.finditer(pattern,clean):
                    counts[kind]+=1
                    hits.append({"label":kind,"folio_line":loc,"source_line":line_num,"character_offset":match.start()})
        joined=re.sub(r"\s+"," ",re.sub(r"\[[^\]]+\]","","\n".join(lines)))
        assert all(joined.count(s)==counts[k] for k,s in LABELS.items())
        volumes.append({"volume":num,"file":name,"sha256":hashlib.sha256(raw).hexdigest(),"source":ROOT+name,"counts":counts,"hits":hits,"chapter_tags":tags})
    return volumes
def check_diagnostics(directory):
    checks=[(1,6,9,["གཞི་རྣམས་ཀྱི་སྤྱི་སྡོམ་ལ།","དགེ་འདུན་དབྱེན","རབ་ཏུ་འབྱུང་བའི་གཞིའི་སྤྱི་སྡོམ་ལ།"]),
            (1,9,10,["སྤྱི་སྡོམ་ལ།","སྡོམ་ལ།"]),
            (1,2075,2076,["གསོ་སྦྱོང་གི་གཞིའི་སྡོམ་ལ།","ཀ་བི་ན"]),
            (1,3755,3756,["སྡོམ་གྱི་ཚིགས་སུ་བཅད་པ","བཞིའམ་ལྷག་པ","ལྔའམ་ལྷག་པ"]),
            (3,2889,2891,["ཡུལ་ཙམ་པར","ལུང་བར་མ","ཡང་དག་པར་འགྲོ་བའི་ལེའུ"]),
            (13,4945,4947,["འདུལ་བ་གཞུང་དམ་པ་རྫོགས","སྤྱིའི་སྡོམ་ལ།"])]
    for vol,start,end,terms in checks:
        lines=(directory/f"{vol:03d}-tagged.txt").read_text(encoding="utf-8-sig").splitlines()
        t=" ".join(lines[start-1:end])
        assert all(s in t for s in terms),(vol,start,terms)
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source-dir",type=Path,required=True)
    p.add_argument("--record",type=Path,default=Path(__file__).resolve().parents[1]/"_collections/uddana-derge-vinaya-review-20270101.json")
    args=p.parse_args()
    volumes=inventory(args.source_dir)
    check_diagnostics(args.source_dir)
    assert volumes==json.loads(args.record.read_text())["volumes"]
    print("Verified 13 source hashes, "+str(sum(sum(v["counts"].values()) for v in volumes))+" exact-label hits and six diagnostic windows.")
