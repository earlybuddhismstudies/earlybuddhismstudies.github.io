#!/usr/bin/env python3
"""Read-only, literal jhā token census against EBS core.sqlite; no doctrine inferred."""
import argparse, collections, json, pathlib, re, sqlite3, unicodedata

TOKEN = re.compile(r"[a-zāīūṅñṭḍṇḷṁ]+")
# These are explicit burning contexts, not all instances with a fire metaphor.
BURN_EXACT = {"dn16:6.23.1","dn16:6.23.3","dn16:6.23.4","dn21:1.3.3","dn2:10.12","mn43:22.18"}
VERIFIED_BURN = {"an10.7:5.3","an3.35:3.4","mn140:24.6","sn12.53:2.1","sn12.53:4.1","sn12.54:1.2","sn12.54:2.1","sn22.88:5.1","sn36.7:9.1","sn36.8:7.1","sn54.8:22.1","ud6.9:1.3"} | BURN_EXACT

def group(t,ref):
    # Use reference-level disambiguation only where the actual words clearly concern fire.
    # This is a screening category, not full-context adjudication.
    base = ref.split(":")[0]
    if t.startswith("jhāp") or t.startswith("jhāma"):
        return "burn-family"
    if t.startswith("nijjhām"):
        return "burn-asceticism-boundary"
    if t.startswith("sampajjhāy"):
        return "burn-metaphor-boundary"
    if t.startswith("jhāy") and (ref in VERIFIED_BURN or (
        base == "an7.66" and ref.startswith("an7.66:9.") or
        base == "mn146" and ref in {f"mn146:{i}.{j}" for i in [9,22] for j in [1,3,8]} or
        base in {"ud8.9","ud8.10"})):
        return "burn-context-candidate"
    if base == "mn127" and t.startswith("jhāy"):
        return "lamp-meditator-analogy-review"
    if t.startswith("pakkajjhāna"):
        return "ambiguous-compound-review"
    if t.startswith(("abhijjhā", "anabhijjhā", "nābhijjhā")):
        return "covetousness-separate"
    if t.startswith(("sajjhāy","asajjhāy","anusajjhāy")):
        return "recitation-separate"
    if t.startswith(("ujjhā","santujjhā")):
        return "complaint-separate"
    if t.startswith(("ajjhāyak","anajjhāyak","mantajjhāyak","ajjhāyako")):
        return "reciter-wordplay-separate"
    if ("upajjhāy" in t):
        return "preceptor-separate"
    if t.startswith(("pajjhāy","apajjhāy","avajjhāy")) or "pajjhāyana" in t or (base in {"mn50","mn108","an11.9","an6.46"} and t.startswith("nijjhāy")):
        return "prefixed-meditation-brooding-review"
    if t.startswith(("nijjhā","upanijjhā","atinijjhā","sunijjhā")) or "nijjhānakkhant" in t:
        return "reflection-inspection-review"
    if t.startswith("jhāy") or t.startswith(("ajhāy","mahājhāy","avitakkajhāy")) or t.endswith("jjhāyi") or "jhāyitaṁ" in t:
        return "meditation-verb-agent-review"
    if t.startswith("avañjhā"):
        return "other-substring"
    if ("jhān" in t):
        return "jhāna-noun-compound-review"
    return "other-substring"
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database",type=pathlib.Path)
    parser.add_argument("output",type=pathlib.Path)
    a=parser.parse_args()
    con=sqlite3.connect(a.database.resolve().as_uri()+"?mode=ro",uri=True)
    metadata=dict(con.execute("select key,value from metadata"))
    rows=[]
    forms=collections.defaultdict(collections.Counter)
    groups=collections.Counter()
    group_refs=collections.defaultdict(set)
    unique_refs=set()
    scope_counts=dict(con.execute("select scope,count(*) from segments group by scope"))
    for ref,file,scope,heading,raw in con.execute("select ref,file,scope,heading,original from segments where original like '%jhā%' order by file,id"):
        counts=collections.Counter(t for t in TOKEN.findall(unicodedata.normalize("NFC",raw.lower()).replace("ṃ","ṁ")) if "jhā" in t)
        if not counts: continue
        unique_refs.add(ref)
        hits=[]
        for t,n in sorted(counts.items()):
            g=group(t,ref)
            groups[g]+=n
            forms[g][t]+=n
            group_refs[g].add(ref)
            hits.append([t,n,g])
        rows.append({"ref":ref,"file":file,"heading_flag":bool(heading),"hits":hits})
    result={"schema":1,"scope":"EBS core SQLite, all stored rows; literal NFC normalized jhā substring, no expansion of abbreviation or lexical recall claims","source":metadata,"scope_rows":scope_counts,"matching_rows":len(rows),"distinct_references":len(unique_refs),"matching_tokens":sum(groups.values()),"groups":[{"id":g,"tokens":n,"refs":len(group_refs[g]),"forms":dict(sorted(forms[g].items()))} for g,n in sorted(groups.items())],"rows":rows}
    a.output.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k not in ["rows","groups"]},ensure_ascii=False))
    for g,n in sorted(groups.items()):print(g,n,len(group_refs[g]),len(forms[g]))
if __name__=="__main__":main()
