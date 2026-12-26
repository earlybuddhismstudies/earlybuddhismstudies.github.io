"""Cross-corpus source locations, variants and historical review leads.
No raw restricted text or semantic alignment is exported.
"""
import argparse
from collections import Counter, defaultdict
from html.parser import HTMLParser
import hashlib
import json
from pathlib import Path
import re
import runpy
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "_research-memory/primary-sources.json"
VARIANT_PATHS = ("variant/pli/ms/sutta", "variant/pli/ms/vinaya", "variant/lzh/sct/sutta")
ID = "{http://www.w3.org/XML/1998/namespace}id"
TEI = "{http://www.tei-c.org/ns/1.0}"
CB = "{http://www.cbeta.org/ns/1.0}"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",",":"))+"\n", encoding="utf-8")


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def revision(root):
    return subprocess.check_output(["git","-C",str(root),"rev-parse","HEAD"],text=True).strip()


class Identity(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.articles = []
        self.active = False
        self.paragraph = False
        self.letters = 0

    def handle_starttag(self, tag, attrs):
        if tag == "article":
            a = dict(attrs)
            self.articles.append([a.get("id"),a.get("lang")])
            self.active = True
        if tag=="p":
            self.paragraph=True

    def handle_endtag(self, tag):
        if tag=="article":
            self.active=False
        if tag=="p":
            self.paragraph=False

    def handle_data(self, text):
        if self.active and self.paragraph:
            self.letters += sum(c.isalpha() for c in text)


def html_identity(uid, language, raw):
    p = Identity()
    p.feed(raw.decode("utf-8"))
    p.close()
    if p.articles != [[uid,language]]:
        return "identity-review", p.articles
    if not p.letters:
        return "body-review", p.articles
    if uid == "up":
        return "collection-only", p.articles
    return "exact-document-candidate", p.articles


def uid_of(ref):
    return ref.split("#",1)[0].split(":",1)[0]


def source_row(source, coll, path, raw, root, status):
    return dict(source=source, collection=coll, path=path.relative_to(root).as_posix(),
                sha256=digest(raw), status=status)


def cbeta_da(raw):
    """Reuse the five-collection parser with the explicit DĀ source identity.
    DĀ numbering comes from the source's own 經 marker, never from analogy."""
    index = runpy.run_path(str(ROOT/"scripts/index-cbeta-parallels.py"))
    parse = index["divisions"]
    parse.__globals__["SOURCES"] = {**index["SOURCES"], "da":"T01n0001"}
    rows, skipped = parse(raw,"da")
    members = [uid for row in rows for uid in row["members"]]
    if len(members)!=len(set(members)):
        raise ValueError("Duplicate DĀ source division")
    return rows,skipped


def cbeta_variants(raw, filename):
    """Retain inline and stand-off apparatus locators, not readings."""
    tree = ET.fromstring(raw)
    body = tree.find(".//"+TEI+"body")
    if body is None:
        raise ValueError("Missing CBETA body: "+filename)
    out, anchors = [], defaultdict(list)
    def readings(node):
        return [dict(kind=child.tag.split("}")[-1],
                     witnesses=(child.get("wit") or "").split(),resp=child.get("resp"))
                for child in node if child.tag in (TEI+"lem",TEI+"rdg")]
    def walk(node, paragraph=None, line=None):
        if node.tag in (TEI+"p", TEI+"lg"):
            paragraph = node.get(ID) or paragraph
        if node.tag == TEI+"lb" and node.get("ed")=="T":
            line = node.get("n") or line
        if node.get(ID):
            anchors["#"+node.get(ID)].append(dict(paragraph=paragraph,line=line))
        if node.tag == TEI+"app":
            out.append(dict(id=node.get(ID), paragraph=paragraph, line=line,
                ordinal=len(out)+1, readings=readings(node),status="inline-location"))
        for child in node:
            line=walk(child,paragraph,line)
        return line
    walk(body)
    back=tree.find(".//"+TEI+"back")
    if back is not None:
        for node in back.iter(TEI+"app"):
            first,last=node.get("from"),node.get("to")
            starts,ends=anchors.get(first,[]),anchors.get(last,[])
            located=len(starts)==1 and len(ends)==1
            out.append(dict(id=node.get(ID),ordinal=len(out)+1,from_anchor=first,to_anchor=last,
                paragraph=starts[0]["paragraph"] if len(starts)==1 else None,
                line=starts[0]["line"] if len(starts)==1 else None,
                end_paragraph=ends[0]["paragraph"] if len(ends)==1 else None,
                end_line=ends[0]["line"] if len(ends)==1 else None,
                status="stand-off-located" if located else "anchor-review",readings=readings(node)))
    return out


def cbeta_apparatus_counts(catalog, xml):
    """Map source paragraph IDs to apparatus counts, never across editions."""
    result={}
    for collection, data in xml.items():
        by_p=Counter(row["paragraph"] for row in data["locations"]
                     if row.get("paragraph") and row["status"]!="anchor-review")
        for uid, rows in catalog["documents"].items():
            for row in rows:
                if row["source"]!="cbeta" or row["collection"]!=collection:
                    continue
                count=sum(by_p[p] for p in row["paragraph_ids"])
                if count:
                    result.setdefault(uid,[]).append(dict(source_id=row["source_id"],collection=collection,count=count))
    return result


def build_catalog(sources, roots, relationships):
    docs=defaultdict(list)
    root_refs=set()
    counts=Counter()
    for key in ("bilara","sc-data"):
        root=roots[key]
        for coll in sources[key]["collections"]:
            if coll["kind"]=="translation":
                continue
            base=root/coll["path"]
            for path in sorted(base.rglob("*.json" if key=="bilara" else "*.html")):
                raw=path.read_bytes()
                if key=="bilara":
                    uid=path.stem.split("_root-",1)[0]
                    data=json.loads(raw)
                    refs=[r for r,v in data.items() if isinstance(v,str) and v.strip()]
                    root_refs.update(refs)
                    status="exact-document-candidate" if any(r.startswith(uid+":") and ":0." not in r for r in refs) else "identity-review"
                    row=source_row(key,coll["id"],path,raw,root,status)
                    row["segments"]=len(refs)
                    row["segment_uid_candidates"]=sorted({uid_of(r) for r in refs})
                else:
                    uid=path.stem
                    status,articles=html_identity(uid,coll["language"],raw)
                    row=source_row(key,coll["id"],path,raw,root,status)
                    row["articles"]=articles
                docs[uid].append(row)
                counts[coll["id"]]+=1
    # Use the established CBETA parser, retaining the combined divisions.
    index=runpy.run_path(str(ROOT/"scripts/index-cbeta-parallels.py"))
    cbeta_counts={}
    xml_variants={}
    for coll in sources["cbeta"]["collections"]:
        path=roots["cbeta"]/coll["path"]
        if not path.is_file():
            raise ValueError("Missing pinned CBETA source "+coll["path"])
        raw=path.read_bytes()
        rows,skipped=cbeta_da(raw) if coll["id"]=="da" else index["divisions"](raw,coll["id"])
        cbeta_counts[coll["id"]]=dict(divisions=len(rows),skipped_markers=skipped,
            uids=len({u for row in rows for u in row["members"]}))
        if not rows:
            raise ValueError("Unresolved collection "+coll["id"])
        file_meta=source_row("cbeta",coll["id"],path,raw,roots["cbeta"],"division-candidate")
        for row in rows:
            meta={**file_meta,**row}
            for uid in row["members"]:
                docs[uid].append(meta)
        xml_variants[coll["id"]]=dict(path=coll["path"],source="cbeta",
            sha256=digest(raw),locations=cbeta_variants(raw,path.name))
    # Preserve all direct relationships exactly, not transitive edges.
    relation_index=relationships["index"]
    endpoints=set(relation_index)
    unresolved={}
    statuses=Counter()
    for uid in sorted(endpoints):
        rows=docs.get(uid,[])
        good=[r for r in rows if r["status"] in ("exact-document-candidate","division-candidate")]
        if any(n>1 for n in Counter((r["source"],r["collection"]) for r in good).values()):
            status="multiple-location-review"
        elif good:
            status="source-candidate"
        elif rows:
            status="identity-or-body-review"
        elif re.fullmatch(r"up\d+\.\d+",uid) and docs.get("up"):
            status="collection-only"
        elif "-" in uid and re.search(r"\d-\d",uid):
            status="range-review"
        else:
            status="unresolved"
        statuses[status]+=1
        if status!="source-candidate":
            unresolved[uid]=status
    report=dict(schema=1,sources=sources,relationship_commit=relationships["commit"],
        relationship_edge_count=relationships["edge_count"],document_counts=counts,
        cbeta=cbeta_counts,endpoint_statuses=statuses,unresolved=unresolved,
        documents=dict(docs),scope="Direct catalogue relations and source locations only; no inferred alignment or dating.")
    return report, root_refs, xml_variants


def variants(root, root_refs):
    entries=defaultdict(list)
    stats={}
    for folder in VARIANT_PATHS:
        files=sorted((root/folder).rglob("*.json"))
        counts=Counter()
        for path in files:
            raw=path.read_bytes()
            data=json.loads(raw)
            for ref, value in data.items():
                if not isinstance(value,str):
                    raise ValueError("Non-text variant "+ref)
                if value.strip():
                    status="exact-root-ref" if ref in root_refs else "root-ref-review"
                    counts[status]+=1
                    entries[ref].append(dict(path=path.relative_to(root).as_posix(),
                        source="bilara",sha256=digest(value.encode("utf-8")),status=status))
                else:
                    counts["empty-apparatus"]+=1
        stats[folder]=dict(files=len(files),counts=counts)
    return dict(entries=dict(entries),stats=stats,
        scope="Nonempty source apparatus entries retained as source pointers and checksums; no reading selected. Empty apparatus does not establish absence of variants.")


def direct(index, uid):
    return [{"source":a,"relation":k,"target":b,"other":uid_of(b if uid_of(a)==uid else a)}
            for a,k,b in index.get(uid,[]) if uid in (uid_of(a),uid_of(b))]


def retro(findings, graph, relationships, catalog, variant_index, revision_id):
    """Group source-review leads by existing finding without changing its evidence."""
    index=relationships["index"]
    docs=catalog["documents"]
    variants=variant_index["entries"]
    cbeta_counts=variant_index.get("cbeta_by_uid",{})
    groups={}
    units={}
    def add(ref):
        uid=uid_of(ref)
        key=ref
        if key not in units:
            relations=direct(index,uid)
            variant_rows=variants.get(ref,[])
            if not relations and not variant_rows and uid not in catalog["unresolved"] and uid not in cbeta_counts:
                return None
            linked={r["other"] for r in relations}
            units[key]=dict(ref=ref,uid=uid,relations=relations,
                exact_variants=variant_rows,
                related_cbeta_apparatus={u:cbeta_counts[u] for u in sorted(linked|{uid}) if u in cbeta_counts},
                document_candidates=sorted(u for u in linked if u in docs),
                unresolved={u:catalog["unresolved"][u] for u in sorted(linked) if u in catalog["unresolved"]})
        return key
    for fid,f in sorted(findings.items()):
        if f.get("retired"):
            continue
        roles=defaultdict(set)
        profile=f.get("profile") or {}
        for evidence in profile.get("evidence",[]):
            for ref in evidence["segments"]:
                roles[ref].add(evidence["role"])
        refs=sorted(set(f["refs"])|set(roles))
        selected=[]
        for ref in refs:
            if key:=add(ref):
                selected.append(dict(ref=key,roles=sorted(roles[ref])))
        if not selected:
            continue
        affected={p for item in selected for p in graph["citations"].get(item["ref"],[])}
        groups[fid]=dict(finding=fid,type=f["type"],pages=f["pages"],fingerprint=f["fingerprint"],
            references=selected,related_pages=sorted(affected),status="review-lead",
            exact_variant_refs=sum(bool(units[r["ref"]]["exact_variants"]) for r in selected),
            unresolved_refs=sum(bool(units[r["ref"]]["unresolved"]) for r in selected),
            related_cbeta_apparatus_refs=sum(bool(units[r["ref"]]["related_cbeta_apparatus"]) for r in selected))
    page_leads={}
    for path,page in sorted(graph.get("pages",{}).items()):
        if page.get("hub"):
            continue
        selected=sorted(set(key for ref in page["citations"] if (key:=add(ref))))
        if selected:
            page_leads[path]=dict(section=page["section"],blob=page["blob"],references=selected,
                status="review-lead")
    return dict(revision=revision_id,source_revisions={k:v["commit"] for k,v in catalog["sources"].items()},
        findings=groups,pages=page_leads,source_units=units,stats=dict(findings=len(groups),
        active_findings=sum(not f.get("retired") for f in findings.values()),source_units=len(units),
        pages=len(page_leads),sections=Counter(p["section"] for p in page_leads.values()),
        findings_with_exact_variant=sum(bool(v["exact_variant_refs"]) for v in groups.values()),
        findings_with_unresolved=sum(bool(v["unresolved_refs"]) for v in groups.values()),
        findings_with_related_cbeta_apparatus=sum(bool(v["related_cbeta_apparatus_refs"]) for v in groups.values())),
        scope="Historical review leads, not reviewed findings. Reuse existing propagation queue and ledger; preserve support, counterevidence, context and limits.")


def build(args):
    sources=read(REGISTRY)["sources"]
    roots={key:args.sources/key for key in sources}
    for key,root in roots.items():
        if revision(root)!=sources[key]["commit"]:
            raise ValueError("Source revision mismatch "+key)
    relations=read(args.index)
    if relations["commit"]!=sources["sc-data"]["commit"]:
        raise ValueError("Relationship revision mismatch")
    catalog,refs,xml=build_catalog(sources,roots,relations)
    vi=variants(roots["bilara"],refs)
    vi["source_commit"]=sources["bilara"]["commit"]
    vi["cbeta_commit"]=sources["cbeta"]["commit"]
    vi["cbeta_apparatus"]=xml
    vi["cbeta_by_uid"]=cbeta_apparatus_counts(catalog,xml)
    args.output.mkdir(parents=True,exist_ok=True)
    write(args.output/"catalog.json",catalog)
    write(args.output/"variants.json",vi)
    stats=dict(relationships=catalog["relationship_edge_count"],documents=len(catalog["documents"]),
        endpoint_statuses=catalog["endpoint_statuses"],document_counts=catalog["document_counts"],
        cbeta=catalog["cbeta"],variant_stats=vi["stats"],variant_refs=len(vi["entries"]),
        cbeta_apparatus={k:dict(total=len(v["locations"]),statuses=Counter(r["status"] for r in v["locations"])) for k,v in xml.items()},
        cbeta_uids_with_apparatus=len(vi["cbeta_by_uid"]))
    write(args.output/"stats.json",stats)
    print(json.dumps(stats,ensure_ascii=False))


def lookup(args):
    c=read(args.folder/"catalog.json")
    v=read(args.folder/"variants.json")
    idx=read(args.folder/"parallel-index.json")
    uid=uid_of(args.ref)
    edges=direct(idx["index"],uid)
    refs=sorted({uid}|{r["other"] for r in edges})
    def located(row):
        src=c["sources"][row["source"]]
        return {**row,"source_url":src["repository"]+"/blob/"+src["commit"]+"/"+row["path"]}
    variant_rows=[located(row) for row in v["entries"].get(args.ref,[])]
    if args.local_sources:
        if revision(args.local_sources/"bilara")!=v["source_commit"]:
            raise ValueError("Variant source revision mismatch")
        for row in variant_rows:
            raw=read(args.local_sources/"bilara"/row["path"])[args.ref]
            if digest(raw.encode("utf-8"))!=row["sha256"]:
                raise ValueError("Variant source content changed")
            row["local_apparatus"]=raw
    data=dict(ref=args.ref,relations=edges,
        witnesses={r:[located(row) for row in c["documents"].get(r,[])] for r in refs},
        unresolved={r:c["unresolved"][r] for r in refs if r in c["unresolved"]},
        variants=variant_rows,related_cbeta_apparatus={r:v.get("cbeta_by_uid",{}).get(r,[]) for r in refs},source_revisions={k:s["commit"] for k,s in c["sources"].items()},
        warning="Candidate relations and exact source locations are not passage alignment or evidence of authenticity.")
    print(json.dumps(data,ensure_ascii=False,indent=2))


def review(args):
    graph=read(args.graph/"graph.json")
    stats=read(args.graph/"stats.json")
    actual=revision(ROOT)
    if stats["revision"]!=actual:
        raise ValueError("Stale propagation graph")
    c=read(args.folder/"catalog.json")
    v=read(args.folder/"variants.json")
    idx=read(args.folder/"parallel-index.json")
    data=retro(read(args.graph/"findings.json"),graph,idx,c,v,actual)
    write(args.output,data)
    print("Historical source review",json.dumps(data["stats"]))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest="command",required=True)
    b=sub.add_parser("build")
    b.add_argument("--sources",type=Path,required=True)
    b.add_argument("--index",type=Path,required=True)
    b.add_argument("--output",type=Path,required=True)
    l=sub.add_parser("lookup")
    l.add_argument("folder",type=Path)
    l.add_argument("ref")
    l.add_argument("--local-sources",type=Path,help="Read exact variant apparatus from a pinned local source; do not export")
    r=sub.add_parser("review")
    r.add_argument("folder",type=Path)
    r.add_argument("--graph",type=Path,required=True)
    r.add_argument("--output",type=Path,required=True)
    a=parser.parse_args()
    {"build":build,"lookup":lookup,"review":review}[a.command](a)


if __name__=="__main__":
    main()
