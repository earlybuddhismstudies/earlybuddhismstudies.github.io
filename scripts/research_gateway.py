"""EBS-first retrieval: route existing indexes, not a new corpus or evidence engine.

Query is offline. Prepare explicitly materializes immutable EBS releases in an
external cache. Full source context, parallel identity, and scholarly review
remain required. Never publish local-only data or private questions.
"""
import argparse
import contextlib
import hashlib
import io
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import subprocess
import sys
import tarfile
import tempfile
import unicodedata
import urllib.parse
import urllib.request

import primary_text_corpus as primary
import parallel_corpus as parallel

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = "_research-memory/primary-sources.json"
REPOSITORY = "https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io"
SPECS = {
    "primary": ([REGISTRY, "scripts/primary_text_corpus.py", "scripts/build-corpus-index.py"],
                "primary-corpus", ("corpus.sqlite", "witnesses.sqlite", "manifest.json")),
    "parallel": ([REGISTRY, "scripts/parallel_corpus.py", "scripts/index-cbeta-parallels.py",
                  "scripts/build-parallel-index.py"], "parallel-corpus",
                 ("catalog.json", "variants.json", "stats.json", "parallel-index.json")),
}
REF = re.compile(r"[a-z][a-z0-9.-]*\d[a-z0-9.-]*(?::[a-z0-9.:-]+)?\Z")
SHA = re.compile(r"[0-9a-f]{40}\Z")
REASONS = ("archive-unavailable", "source-not-indexed", "no-candidate", "unresolved-witness",
           "stale-source", "context-required", "counterevidence-required", "edition-check",
           "research-memory-unavailable", "gateway-unavailable")
MAX_REFS = 8
MAX_ARCHIVE_BYTES = 1_000_000_000


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def dump(value):
    return json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True)


def sha(path):
    with Path(path).open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def registry(root):
    return load(root / REGISTRY)


def tag(kind, root=ROOT):
    """Match the two existing archive workflows' sha256sum fingerprints."""
    files, prefix, _ = SPECS[kind]
    payload = "".join(f"{sha(root / p)}  {p}\n" for p in files).encode()
    return prefix + "-v1-" + hashlib.sha256(payload).hexdigest()[:20]


def outside_repo(path, root=ROOT):
    if path.resolve().is_relative_to(root.resolve()):
        raise ValueError("Keep caches and local-only data outside the repository")
    return path


def default_cache():
    return Path(os.getenv("EBS_RESEARCH_CACHE", Path.home()/".cache/ebs-research")).expanduser()


def revision(root):
    return subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"],
                                   text=True).strip()


def normalize_ref(value):
    value = unicodedata.normalize("NFC", value.strip().casefold())
    value = value.replace("ā", "a")
    value = re.sub(r"^([a-z]+)\s+(?=\d)", r"\1", value)
    if not REF.fullmatch(value) or len(value) > 120:
        raise ValueError("Use a source UID or exact segment such as sn46.54:12.2")
    return value


def validate(kind, folder, root=ROOT, allow_local=False):
    """Check original release inputs and source revisions; reject stale cache."""
    reg = registry(root)
    expected = {k: v["commit"] for k, v in reg["sources"].items()}
    _, _, names = SPECS[kind]
    if not all((folder/n).is_file() for n in names):
        raise ValueError("Archive is incomplete")
    if kind == "primary":
        manifest = load(folder/"manifest.json")
        if manifest.get("registry_sha256") != sha(root/REGISTRY):
            raise ValueError("Primary corpus registry fingerprint mismatch")
        if {k: v["commit"] for k, v in manifest["sources"].items()} != expected:
            raise ValueError("Primary source revision mismatch")
        if manifest["mode"] not in ("release", "local-only"):
            raise ValueError("Unknown corpus mode")
        if manifest["mode"] == "local-only" and not allow_local:
            raise ValueError("Local-only primary corpus requires explicit --local-primary")
        for name in ("corpus.sqlite", "witnesses.sqlite"):
            if sha(folder/name) != manifest["files"][name]:
                raise ValueError("Corpus checksum mismatch: "+name)
        with primary.connect_read(folder/"corpus.sqlite") as db:
            if dict(db.execute("SELECT key,value FROM metadata")).get("commit") != expected["bilara"]:
                raise ValueError("Pāli SQLite source revision mismatch")
        return {"mode": manifest["mode"], "source_revisions": expected,
                "coverage": [{"id": a["id"], "status": a["status"]} for a in manifest["collections"]]}
    catalog = load(folder/"catalog.json")
    index = load(folder/"parallel-index.json")
    variants = load(folder/"variants.json")
    stats = load(folder/"stats.json")
    if {k:v["commit"] for k,v in catalog["sources"].items()} != expected:
        raise ValueError("Parallel source revision mismatch")
    if catalog["relationship_commit"] != expected["sc-data"] or index["commit"] != expected["sc-data"]:
        raise ValueError("Parallel relationship revision mismatch")
    if variants["source_commit"] != expected["bilara"] or variants["cbeta_commit"] != expected["cbeta"]:
        raise ValueError("Variant source revision mismatch")
    if index["edge_count"] != stats["relationships"] or catalog["relationship_edge_count"] != stats["relationships"]:
        raise ValueError("Parallel metadata count mismatch")
    return {"mode":"metadata-only", "source_revisions":expected, "stats":stats}


def extract_archive(archive, dest, kind):
    """Allow only the named regular files from an existing versioned archive."""
    allowed = set(SPECS[kind][2])
    seen, size = set(), 0
    with tarfile.open(archive, "r:gz") as t:
        for member in t:
            if member.name not in allowed or not member.isfile() or member.name in seen:
                raise ValueError("Unexpected archive member: "+member.name)
            seen.add(member.name)
            size += member.size
            if size > MAX_ARCHIVE_BYTES:
                raise ValueError("Archive exceeds size limit")
            with t.extractfile(member) as src, (dest/member.name).open("xb") as out:
                shutil.copyfileobj(src, out)
    if seen != allowed:
        raise ValueError("Missing archive members")


def download(url, out):
    # Only constructed immutable EBS release or registry-pinned source URLs; query never calls this.
    request = urllib.request.Request(url, headers={"User-Agent":"EBS-research-gateway"})
    with urllib.request.urlopen(request, timeout=60) as response, out.open("xb") as f:
        size = 0
        while chunk := response.read(1024*1024):
            size += len(chunk)
            if size > MAX_ARCHIVE_BYTES:
                raise ValueError("Download exceeds size limit")
            f.write(chunk)


def prepare_one(kind, cache, source=None, offline=False, root=ROOT):
    dest = cache/tag(kind, root)
    if dest.exists():
        validate(kind, dest, root)
        return {"status":"reused","folder":str(dest),"tag":dest.name}
    cache.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".prepare-", dir=cache) as tmp:
        tmp = Path(tmp)
        stage = tmp/"unpacked"
        stage.mkdir()
        if source is None:
            if offline:
                raise ValueError("No matching cached release or imported archive; offline")
            source = tmp/"archive.tar.gz"
            filename = SPECS[kind][1]+".tar.gz"
            download(f"{REPOSITORY}/releases/download/{dest.name}/{filename}", source)
        extract_archive(Path(source),stage,kind)
        validate(kind,stage,root)
        # Another session may have populated the cache while we worked.
        try:
            stage.rename(dest)
        except OSError:
            if not dest.is_dir():
                raise
            validate(kind,dest,root)
        return {"status":"prepared","folder":str(dest),"tag":dest.name}


def call_json(function, **kwargs):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        function(argparse.Namespace(**kwargs))
    return json.loads(out.getvalue())


def bounded(rows, limit):
    rows = list(rows)
    return {"items": rows[:limit], "total":len(rows), "truncated":len(rows)>limit}


def memory_for(folder, rev, keys, limit):
    """Use existing generated research memory/reuse and graph, not stale prose."""
    stats = load(folder/"stats.json")
    if stats.get("revision") != rev:
        raise ValueError("Research memory is not from requested EBS revision")
    records, index, citations = (load(folder/(n+".json")) for n in ("records","index","citations"))
    result = {}
    for key in dict.fromkeys(keys):
        ids = ([key] if key in records else []) + index.get(key, [])
        items = []
        for rid in dict.fromkeys(ids):
            rec = records.get(rid)
            if rec and not rec["data"].get("retired") and rec["data"].get("status") != "withdrawn":
                items.append({"id":rid,**rec})
        result[key] = {"records":bounded(items,limit), "citing_pages":bounded(citations.get(key,[]),limit)}
        # The existing reuse index establishes valid paths. No arbitrary path reads.
        reuse_index = folder/"reuse/index.json"
        if reuse_index.is_file():
            ri = load(reuse_index)
            if ri["stats"]["revision"] == rev and key in ri["targets"]:
                path = (folder/"reuse"/(key+".json")).resolve()
                if path.is_relative_to((folder/"reuse").resolve()) and path.is_file():
                    result[key]["reuse"] = {k:bounded(v,limit) for k,v in load(path).items()}
    graph = folder/"propagation"
    linked = primary.graph_links(graph, [k for k in keys if REF.fullmatch(k)], rev) if (graph/"stats.json").is_file() else None
    if linked:
        for row in linked["links"].values():
            row["counts"]={k:len(v) for k,v in row.items()}
            for k in row["counts"]:
                row[k]=row[k][:limit]
    return {"revision":rev,"leads":result,"propagation":linked,
            "warning":"Existing records and reference matches are leads; read evidence, qualifications and full context."}


def core_lookup(path, refs, root, limit, lang=None, collection=None, text=None):
    """A bounded exact-reference fallback for the existing core artifact."""
    if text or lang not in (None,"pli") or collection not in (None,"pali-sutta"):
        raise ValueError("Core fallback supports Pāli exact references only")
    source = registry(root)["sources"]["bilara"]
    results = {}
    with primary.connect_read(path) as db:
        if dict(db.execute("SELECT key,value FROM metadata")).get("commit") != source["commit"]:
            raise ValueError("Core artifact revision mismatch")
        db.row_factory = sqlite3.Row
        for ref in refs:
            rows = db.execute("SELECT ref,file,scope,original FROM segments WHERE ref=? OR substr(ref,1,length(?)+1)=?||':' ORDER BY id LIMIT ?",(ref,ref,ref,limit+1))
            hits = []
            for row in rows:
                r = dict(row)
                r.update(collection="pali-sutta",language="pli",kind="original",revision=source["commit"],
                         source_url=source["repository"]+"/blob/"+source["commit"]+"/root/pli/ms/sutta/"+r["file"])
                hits.append(r)
            results[ref] = bounded(hits,limit)
    return results


def append_record(path, row):
    """Atomic append of metadata only, deduplicated by technical fingerprint.

    File locking avoids duplicate concurrent local writes. No source text,
    question wording, private data or source-review decisions enter the log.
    """
    import fcntl
    path.parent.mkdir(parents=True,exist_ok=True)
    key = hashlib.sha256(json.dumps(row,sort_keys=True,separators=(",",":")).encode()).hexdigest()[:24]
    row = {**row,"id":key}
    with path.open("a+",encoding="utf-8") as f:
        fcntl.flock(f,fcntl.LOCK_EX)
        f.seek(0)
        if any(json.loads(line).get("id")==key for line in f if line.strip()):
            return False
        f.write(json.dumps(row,ensure_ascii=False,sort_keys=True)+"\n")
        return True


def cached_witness(row, cache, root):
    source=registry(root)["sources"][row["source"]]
    rel=Path(row["path"])
    if rel.is_absolute() or ".." in rel.parts:
        raise ValueError("Unsafe witness path")
    path=cache/"witnesses"/row["source"]/source["commit"]/rel
    if path.is_file() and sha(path)==row["sha256"]:
        return {**row,"local_file":str(path),"materialization":"checksum-verified"}
    return {**row,"materialization":"not-verified"}


def query(args, root=ROOT):
    refs = list(dict.fromkeys(normalize_ref(r) for r in args.ref))
    if len(refs)>MAX_REFS or not 1<=args.limit<=100:
        raise ValueError("Use at most eight references and a limit of 1–100")
    if not refs and not args.text and not args.study:
        raise ValueError("Supply --ref, --text or --study")
    rev = revision(root)
    if subprocess.check_output(["git","-C",str(root),"status","--porcelain","--untracked-files=no"],text=True).strip():
        raise ValueError("Use a clean committed EBS checkout for revision-matched retrieval")
    cache = outside_repo(args.cache,root)
    if args.local_primary:
        outside_repo(args.local_primary,root)
    result = {"schema":1,"ebs_revision":rev,"expected_archives":{k:tag(k,root) for k in SPECS},
              "references":list(refs),"layers":{},"gaps":[],
              "warning":"Offline candidate retrieval, not evidence approval. Check complete discourse, scope, variants and counterevidence."}
    def gap(reason, layer, ref=None, **extra):
        row = dict(reason=reason,layer=layer,**extra)
        if ref:
            row["ref"]=ref
        result["gaps"].append(row)
    # Retrieve prior work first for explicit study and references.
    memory = args.memory or (cache/"memory"/rev if (cache/"memory"/rev).is_dir() else root/"research-memory")
    memory_keys = ([args.study] if args.study else []) + refs + [r.split(":")[0] for r in refs]
    if memory_keys:
        try:
            result["layers"]["research_memory"]=memory_for(memory,rev,memory_keys,args.limit)
        except (OSError,ValueError,KeyError) as e:
            gap("research-memory-unavailable","research-memory",detail=str(e))
    primary_folder = args.local_primary or args.primary or cache/tag("primary",root)
    try:
        cov = validate("primary",primary_folder,root,allow_local=bool(args.local_primary))
        if args.local_primary and cov["mode"]!="local-only":
            raise ValueError("--local-primary must name a local-only index")
        result["layers"]["primary"]={"archive":str(primary_folder),**cov,"queries":{}}
        keys = refs if refs else ([None] if args.text else [])
        for ref in keys:
            q=call_json(primary.search,folder=primary_folder,ref=ref,text=args.text,
                        lang=args.lang,collection=args.collection,limit=args.limit,graph=None,graph_revision=None)
            result["layers"]["primary"]["queries"][ref or "literal-search"]={"hits":q["hits"],"truncated":q["truncated"]}
            if not q["hits"]:
                gap("no-candidate","primary",ref)
            if not refs:
                # The literal search itself supplies source IDs; never infer alignment.
                for hit in q["hits"]:
                    uid=hit["ref"].split(":")[0]
                    if REF.fullmatch(uid) and uid not in refs and len(refs)<MAX_REFS:
                        refs.append(uid)
                result["derived_reference_leads"]=list(refs)
    except (OSError,ValueError,KeyError,sqlite3.Error) as e:
        gap("archive-unavailable","primary",detail=str(e))
        if args.core:
            try:
                result["layers"]["core_fallback"]=core_lookup(args.core,refs,root,args.limit,args.lang,args.collection,args.text)
            except (OSError,ValueError,KeyError,sqlite3.Error) as err:
                gap("archive-unavailable","core",detail=str(err))
    parallel_folder = args.parallel or cache/tag("parallel",root)
    if refs:
        try:
            result["layers"]["parallel"]={**validate("parallel",parallel_folder,root),"queries":{}}
            for ref in refs:
                data=call_json(parallel.lookup,folder=parallel_folder,ref=ref,local_sources=None)
                # Retain exact directed relations first, report omitted counts; full metadata remains in existing lookup.
                all_relations=data["relations"]
                ordered=sorted(all_relations,key=lambda r:(r["relation"]!="full",r["other"],r["source"],r["target"]))
                targets=list(dict.fromkeys([ref.split(":")[0]]+[r["other"] for r in ordered[:args.limit]]))
                compact={**data,"relations":ordered[:args.limit],"relation_count":len(all_relations),
                         "witnesses":{t:[cached_witness(row,cache,root) for row in data["witnesses"][t][:args.limit]] for t in targets if t in data["witnesses"]},
                         "witness_counts":{t:len(data["witnesses"].get(t,[])) for t in targets},
                         "unresolved":{t:data["unresolved"][t] for t in targets if t in data["unresolved"]},
                         "related_cbeta_apparatus":{t:bounded(data["related_cbeta_apparatus"].get(t,[]),args.limit) for t in targets},
                         "variants":data["variants"][:args.limit],"variant_count":len(data["variants"]),
                         "truncated":len(all_relations)>args.limit or len(data["variants"])>args.limit or any(len(data["witnesses"].get(t,[]))>args.limit for t in targets)}
                result["layers"]["parallel"]["queries"][ref]=compact
                for target, rows in compact["witnesses"].items():
                    if not rows:
                        gap("unresolved-witness","parallel",target)
                    elif target!=ref.split(":")[0] and any(x["source"]!="bilara" or x["collection"].startswith("chinese") for x in rows):
                        local_available = args.local_primary and any(
                            c["status"]=="indexed" and c["id"] in {r["collection"] for r in rows}
                            for c in result["layers"].get("primary",{}).get("coverage",[]))
                        local_available=local_available or any(r["materialization"]=="checksum-verified" for r in rows)
                        if not local_available:
                            gap("source-not-indexed","local-witness",target,action="Use gateway witness for exact pinned file or prepare local index; access terms apply")
                # A located witness is not automatically a completed review.
        except (OSError,ValueError,KeyError) as e:
            gap("archive-unavailable","parallel",detail=str(e))
    if args.include_parallel_text and "primary" in result["layers"] and "parallel" in result["layers"]:
        targets = sorted({t for data in result["layers"]["parallel"]["queries"].values()
                          for t in data["witnesses"] if REF.fullmatch(t)}
                         - {r.split(":")[0] for r in refs})
        result["layers"]["parallel_text"]={"total_targets":len(targets),"queries":{},"truncated":len(targets)>MAX_REFS,
            "warning":"Literal source candidates only, not aligned passages. Local-only output stays local."}
        for target in targets[:MAX_REFS]:
            q=call_json(primary.search,folder=primary_folder,ref=target,text=None,lang=None,
                        collection=None,limit=args.limit,graph=None,graph_revision=None)
            result["layers"]["parallel_text"]["queries"][target]={"hits":q["hits"],"truncated":q["truncated"]}
    # Resolve all discovered references against current memory and graph.
    final_keys=([args.study] if args.study else [])+refs+[r.split(":")[0] for r in refs]
    if set(final_keys)!=set(memory_keys):
        try:
            result["layers"]["research_memory"]=memory_for(memory,rev,final_keys,args.limit)
        except (OSError,ValueError,KeyError) as e:
            if not any(g["layer"]=="research-memory" for g in result["gaps"]):
                gap("research-memory-unavailable","research-memory",detail=str(e))
    result["route"]="inspect-ebs-results-before-external-search"
    result["fallback_policy"]="Use pinned EBS source locations first; outside escalation requires a documented need, never an empty hit alone."
    if not args.no_gap_log:
        for g in result["gaps"]:
            # Do not log paths, free-text searches, error messages or quotes.
            ref=g.get("ref")
            if ref and REF.fullmatch(ref):
                append_record(cache/"retrieval-gaps.jsonl",{"kind":"detected-gap","ref":ref,"reason":g["reason"],
                    "layer":g["layer"],"primary_tag":tag("primary",root),"parallel_tag":tag("parallel",root)})
    return result


def witness(args, root=ROOT):
    """Materialize only catalogued, checksum-verified source files, outside Git.

    No general internet search. All downloads derive from the pinned EBS
    location catalogue and registry, and require explicit --fetch.
    """
    cache=outside_repo(args.cache,root)
    folder=args.parallel or cache/tag("parallel",root)
    validate("parallel",folder,root)
    ref=normalize_ref(args.ref)
    data=call_json(parallel.lookup,folder=folder,ref=ref,local_sources=None)
    rows=data["witnesses"].get(ref.split(":")[0],[])
    rows=[r for r in rows if (not args.source or r["source"]==args.source)
          and (not args.collection or r["collection"]==args.collection)]
    if not 1<=args.limit<=8:
        raise ValueError("Witness limit must be 1–8")
    reg=registry(root)["sources"]
    result=[]
    for row in rows[:args.limit]:
        source=reg[row["source"]]
        relative=Path(row["path"])
        if relative.is_absolute() or ".." in relative.parts:
            raise ValueError("Unsafe catalogue path")
        owner_repo=urllib.parse.urlsplit(source["repository"])
        if owner_repo.scheme!="https" or owner_repo.netloc!="github.com":
            raise ValueError("Unexpected pinned repository origin")
        dest=cache/"witnesses"/row["source"]/source["commit"]/relative
        outside_repo(dest,root)
        state="not-materialized"
        if dest.is_file():
            if sha(dest)!=row["sha256"]:
                raise ValueError("Cached witness checksum mismatch; do not overwrite")
            state="reused"
        else:
            local=args.source_tree/row["source"]/relative if args.source_tree else None
            if (local and local.is_file()) or args.fetch:
                dest.parent.mkdir(parents=True,exist_ok=True)
                with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
                    staged=Path(tmp)/"source"
                    if local and local.is_file():
                        shutil.copyfile(local,staged)
                    else:
                        url="https://raw.githubusercontent.com"+owner_repo.path+"/"+source["commit"]+"/"+urllib.parse.quote(relative.as_posix(),safe="/")
                        download(url,staged)
                    if sha(staged)!=row["sha256"]:
                        raise ValueError("Pinned witness checksum mismatch")
                    # Never replace an already materialized different file.
                    try:
                        os.link(staged,dest)
                    except FileExistsError:
                        if sha(dest)!=row["sha256"]:
                            raise ValueError("Concurrent witness checksum mismatch")
                    state="materialized"
                    if not (local and local.is_file()) and args.fetch:
                        append_record(cache/"retrieval-gaps.jsonl",{"kind":"pinned-source-materialization","ref":ref,
                            "reason":"source-not-indexed","source":row["source"],"primary_tag":tag("primary",root),"parallel_tag":tag("parallel",root)})
        result.append({**row,"revision":source["commit"],"status":state,
                       "candidate_status":row["status"],"local_file":str(dest) if state!="not-materialized" else None})
    return {"ref":ref,"witnesses":result,"total_candidates":len(rows),"truncated":len(rows)>args.limit,
            "warning":"Raw files are local only. Candidate locations/identity and variants require full review; no raw text is returned or published."}


def record_fallback(args, root=ROOT):
    outside_repo(args.cache,root)
    # Use only a known pinned source id or an approved public primary source.
    ref=normalize_ref(args.ref) if args.ref else "topic:"+args.topic_key
    if not args.ref and not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,63}",args.topic_key):
        raise ValueError("Use a neutral public topic slug, not free text")
    reg=registry(root)
    if args.source not in (*reg["sources"],"suttacentral","cbeta","other-early-witness","uploaded-project-source"):
        raise ValueError("Use source id (not private URL or free text)")
    row={"kind":"external-fallback","ref":ref,"reason":args.reason,"source":args.source,
         "ebs_revision":revision(root),"primary_tag":tag("primary",root),"parallel_tag":tag("parallel",root)}
    return {"recorded":append_record(args.ledger or args.cache/"retrieval-gaps.jsonl",row),"record":row}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache",type=Path,default=default_cache())
    sub=parser.add_subparsers(dest="command",required=True)
    p=sub.add_parser("prepare",help="Use immutable releases or import existing archives; no source rebuild")
    p.add_argument("--primary-archive",type=Path)
    p.add_argument("--parallel-archive",type=Path)
    p.add_argument("--offline",action="store_true")
    p.add_argument("--only",choices=SPECS)
    p.add_argument("--refresh-memory",action="store_true",help="Reuse existing builders for a clean committed checkout")
    q=sub.add_parser("query",help="Offline EBS-first search with explicit coverage and missing layers")
    q.add_argument("--ref",action="append",default=[])
    q.add_argument("--text")
    q.add_argument("--study")
    q.add_argument("--lang")
    q.add_argument("--collection")
    q.add_argument("--limit",type=int,default=12)
    q.add_argument("--primary",type=Path)
    q.add_argument("--local-primary",type=Path)
    q.add_argument("--parallel",type=Path)
    q.add_argument("--memory",type=Path)
    q.add_argument("--core",type=Path)
    q.add_argument("--no-gap-log",action="store_true")
    q.add_argument("--include-parallel-text",action="store_true",help="Retrieve bounded direct-witness candidates already indexed; local-only output must remain local")
    w=sub.add_parser("witness",help="Locate or explicitly materialize a pinned witness file (local only)")
    w.add_argument("--ref",required=True)
    w.add_argument("--source",choices=("bilara","sc-data","cbeta"))
    w.add_argument("--collection")
    w.add_argument("--parallel",type=Path)
    w.add_argument("--source-tree",type=Path,help="Existing pinned source checkout parent; bytes are checksum-verified")
    w.add_argument("--fetch",action="store_true",help="Fetch only missing exact pinned files; never search the web")
    w.add_argument("--limit",type=int,default=3)
    f=sub.add_parser("record-fallback",help="Log actual external retrieval need, not research content")
    fkey=f.add_mutually_exclusive_group(required=True)
    fkey.add_argument("--ref")
    fkey.add_argument("--topic-key",help="Neutral public slug when no exact UID is known")
    f.add_argument("--reason",choices=REASONS,required=True)
    f.add_argument("--source",required=True)
    f.add_argument("--ledger",type=Path,help="Explicit reviewed project metadata ledger or local path")
    g=sub.add_parser("gaps",help="Group technical gaps for on-demand curation")
    g.add_argument("--ledger",type=Path)
    c=sub.add_parser("coverage",help="Report actual archive scope and missing collections")
    c.add_argument("--primary",type=Path)
    c.add_argument("--parallel",type=Path)
    a=parser.parse_args()
    try:
        if a.command=="prepare":
            outside_repo(a.cache)
            data={}
            for kind in ([a.only] if a.only else SPECS):
                try:
                    data[kind]=prepare_one(kind,a.cache,getattr(a,kind+"_archive"),a.offline)
                except (OSError,ValueError,KeyError,tarfile.TarError) as e:
                    data[kind]={"status":"unavailable","detail":str(e)}
            if a.refresh_memory:
                if subprocess.check_output(["git","-C",str(ROOT),"status","--porcelain","--untracked-files=no"],text=True).strip():
                    raise ValueError("Use clean committed checkout")
                rev=revision(ROOT)
                dest=a.cache/"memory"/rev
                if (dest/"stats.json").is_file() and load(dest/"stats.json")["revision"]==rev:
                    data["memory"]={"status":"reused","folder":str(dest)}
                else:
                    existing=ROOT/"research-memory"
                    current=all(path.is_file() and load(path).get("revision")==rev for path in (existing/"stats.json",existing/"propagation/stats.json"))
                    current=current and (existing/"reuse/index.json").is_file() and load(existing/"reuse/index.json")["stats"]["revision"]==rev
                    if not current:
                        for builder in ("research_memory.py","research_reuse.py","research_propagation.py"):
                            subprocess.run([sys.executable,str(ROOT/"scripts"/builder)],cwd=ROOT,check=True,stdout=sys.stderr)
                    dest.parent.mkdir(parents=True,exist_ok=True)
                    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
                        shutil.copytree(ROOT/"research-memory",Path(tmp)/"memory")
                        try:
                            (Path(tmp)/"memory").rename(dest)
                        except OSError:
                            if not (dest/"stats.json").is_file():
                                raise
                    data["memory"]={"status":"prepared","folder":str(dest)}
            print(dump(data))
            return 2 if any(v["status"]=="unavailable" for v in data.values()) else 0
        if a.command=="query":
            print(dump(query(a)))
        elif a.command=="witness":
            print(dump(witness(a)))
        elif a.command=="record-fallback":
            print(dump(record_fallback(a)))
        elif a.command=="coverage":
            data={}
            for kind in SPECS:
                path=getattr(a,kind) or a.cache/tag(kind)
                try:
                    data[kind]=validate(kind,path)
                except (OSError,ValueError,KeyError) as e:
                    data[kind]={"status":"unavailable","detail":str(e)}
            print(dump({"archives":data,"warning":"Indexed does not mean complete or reviewed. Local-only collections require targeted witness retrieval or a local index."}))
        else:
            from collections import Counter
            paths=[a.ledger] if a.ledger else [ROOT/"_research-memory/source-retrieval-gaps.jsonl",a.cache/"retrieval-gaps.jsonl"]
            distinct={}
            for path in paths:
                if path.is_file():
                    for line in path.read_text().splitlines():
                        if line.strip():
                            row=json.loads(line);distinct[row["id"]]=row
            rows=list(distinct.values())
            counts=Counter((r["kind"],r["ref"],r["reason"]) for r in rows)
            print(dump({"records":len(rows),"groups":[{"kind":k,"ref":ref,"reason":reason,"count":n}
                for (k,ref,reason),n in sorted(counts.items())],"warning":"Technical triage only; no automatic source or evidence judgment."}))
        return 0
    except (OSError,ValueError,KeyError,subprocess.CalledProcessError) as e:
        print(str(e),file=sys.stderr)
        return 2


if __name__=="__main__":
    sys.exit(main())
