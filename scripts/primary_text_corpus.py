"""EBS primary text retrieval. Reuses the existing Pāli corpus.sqlite.

Build: primary_text_corpus.py build --bilara CHECKOUT --output DIR
Local extras: add --local --sc-data CHECKOUT --cbeta CHECKOUT (never publish).
Search: primary_text_corpus.py search DIR --ref mn118:17.2
        primary_text_corpus.py search DIR --text 'vitakka' --lang pli --limit 20
"""
import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import sqlite3
import subprocess
import unicodedata
import xml.etree.ElementTree as ET

REGISTRY = Path(__file__).resolve().parents[1] / "_research-memory/primary-sources.json"


def norm(value):
    return unicodedata.normalize("NFC", value.casefold()).replace("ṃ", "ṁ")


def revision(root):
    return subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()


def connect_read(path):
    return sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)


def sha(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


class VisibleText(HTMLParser):
    """Candidate discovery only; legacy markup and notes are not critical editions."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)

    def text(self):
        return " ".join(" ".join(self.parts).split())


def stage(args):
    """Materialize exact upstream revisions, without fetching unrelated collections."""
    sources = json.loads(REGISTRY.read_text())["sources"]
    args.folder.mkdir(parents=True,exist_ok=True)
    for key, source in sources.items():
        if key != "bilara" and not args.local:
            continue
        root = args.folder/key
        paths = [c["path"] for c in source["collections"]
                 if args.local or c.get("access")=="release"]
        def git(*parts):
            subprocess.run(["git","-C",str(root),*parts],check=True)
        if root.exists():
            if revision(root)!=source["commit"]:
                raise ValueError("Existing source checkout revision differs: "+key)
            if subprocess.check_output(["git","-C",str(root),"status","--porcelain"],text=True).strip():
                raise ValueError("Existing source checkout is not clean: "+key)
        else:
            root.mkdir()
            git("init","-q")
            git("remote","add","origin",source["repository"]+".git")
            git("fetch","--depth","1","--filter=blob:none","origin",source["commit"])
            if key=="cbeta":
                git("sparse-checkout","set","--no-cone",*["/"+p for p in paths])
            else:
                git("sparse-checkout","set",*paths)
            git("checkout","-q","--detach","FETCH_HEAD")
        if key=="cbeta":
            git("sparse-checkout","set","--no-cone",*["/"+p for p in paths])
        else:
            git("sparse-checkout","set",*paths)
        if revision(root)!=source["commit"]:
            raise ValueError("Source checkout verification failed: "+key)


def build(args):
    registry = json.loads(REGISTRY.read_text())
    sources = registry["sources"]
    out = args.output
    out.mkdir(parents=True, exist_ok=True)
    target = out / "witnesses.sqlite"
    if target.exists():
        raise ValueError("Choose a fresh output directory for witnesses")
    if not (out / "corpus.sqlite").is_file():
        raise ValueError("Build existing corpus.sqlite with scripts/build-corpus-index.py first")
    with connect_read(out / "corpus.sqlite") as db:
        meta = dict(db.execute("SELECT key,value FROM metadata"))
        if meta["commit"] != sources["bilara"]["commit"]:
            raise ValueError("Pāli index revision does not match registry")
        counts = db.execute("SELECT scope,count(*),count(DISTINCT file) FROM segments GROUP BY scope").fetchall()
    roots = {"bilara": args.bilara, "sc-data": args.sc_data, "cbeta": args.cbeta}
    for key, root in roots.items():
        if root and revision(root) != sources[key]["commit"]:
            raise ValueError("Source revision mismatch: " + key)
        if key != "bilara" and root and not args.local:
            raise ValueError("Local-only sources require --local")
    records = []
    with sqlite3.connect(target) as db:
        db.executescript("""
        CREATE TABLE witnesses(collection TEXT, source TEXT, revision TEXT,
          path TEXT, ref TEXT, language TEXT, kind TEXT, scope TEXT,
          translator TEXT, original TEXT, normalized TEXT,
          PRIMARY KEY(collection,path,ref));
        CREATE INDEX refs ON witnesses(ref);
        CREATE INDEX languages ON witnesses(language);
        """)
        for key in ("bilara", "sc-data", "cbeta"):
            source = sources[key]
            root = roots[key]
            for coll in source["collections"]:
                entry = {**coll, "source":key, "revision":source["commit"]}
                access = coll.get("access", source.get("access"))
                if coll["id"] == "pali-sutta":
                    entry.update(status="indexed", scopes=counts)
                elif access == "local-only" and (not args.local or root is None):
                    entry.update(status="local-source-not-indexed")
                else:
                    base = root / coll["path"]
                    suffix = "*.json" if key == "bilara" else "*.html"
                    files = [base] if key == "cbeta" and base.is_file() else sorted(base.rglob(suffix))
                    if not files and access == "release":
                        raise ValueError("Required collection empty: " + coll["id"])
                    n = 0
                    for file in files:
                        rel = file.relative_to(root).as_posix()
                        if key == "bilara":
                            rows = json.loads(file.read_text(encoding="utf-8")).items()
                        elif key == "sc-data":
                            parser = VisibleText()
                            parser.feed(file.read_text(encoding="utf-8"))
                            rows = [(file.stem, parser.text())]
                        else:
                            # Search whole XML blocks as source-location candidates;
                            # never equate a CBETA paragraph with an aligned discourse.
                            tree = ET.parse(file)
                            rows = []
                            for i, element in enumerate(tree.iter()):
                                if element.tag.rsplit("}", 1)[-1] in {"p", "l"}:
                                    ref = element.attrib.get("{http://www.w3.org/XML/1998/namespace}id", str(i))
                                    rows.append((file.stem + ":" + ref, "".join(element.itertext())))
                        for ref, original in rows:
                            if not isinstance(original, str):
                                raise ValueError("Non-text segment in " + rel)
                            db.execute("INSERT INTO witnesses VALUES (?,?,?,?,?,?,?,?,?,?,?)", (
                                coll["id"], key, source["commit"], rel, ref, coll.get("language","lzh"),
                                coll.get("kind","xml-location-candidate"), "scope-review",
                                coll.get("translator"), original, norm(original)))
                            n += 1
                    entry.update(status="indexed" if n else "missing-or-empty", files=len(files), segments=n)
                records.append(entry)
        db.commit()
        assert db.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
    # Separate coverage from primary wording; never imply full parallel coverage.
    manifest = {"schema":1,"mode":"local-only" if args.local else "release",
                "registry_sha256":sha(REGISTRY),"collections":records,
                "sources":sources,"limits":registry["limits"],
                "files":{name:sha(out/name) for name in ("corpus.sqlite","witnesses.sqlite")}}
    (out/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps({"mode":manifest["mode"],"collections":[{k:r[k] for k in ("id","status","segments","files","scopes") if k in r} for r in records]},ensure_ascii=False))


def graph_links(folder, refs, expected_revision):
    """Reuse the existing propagation graph; no new graph or inference."""
    stats = json.loads((folder/"stats.json").read_text())
    actual = stats["revision"]
    if actual != expected_revision:
        raise ValueError("Propagation graph revision mismatch")
    graph = json.loads((folder/"graph.json").read_text())
    result = {}
    for ref in sorted(set(refs)):
        broad = ref.partition(":")[0]
        exact_pages = set(graph["citations"].get(ref,[]))
        exact_findings = set(graph["findings_by_ref"].get(ref,[]))
        result[ref] = {
            "exact_pages":sorted(exact_pages) if ":" in ref else [],
            "exact_findings":sorted(exact_findings) if ":" in ref else [],
            "discourse_page_leads":sorted(set(graph["citations"].get(broad,[])) - (exact_pages if ":" in ref else set())),
            "discourse_finding_leads":sorted(set(graph["findings_by_ref"].get(broad,[])) - (exact_findings if ":" in ref else set()))
        }
    return {"revision":actual,"links":result,"warning":"Reference matches are review leads, not proof of parallel identity or finding support."}


def search(args):
    folder = args.folder
    manifest = json.loads((folder/"manifest.json").read_text())
    if not args.ref and not args.text:
        raise ValueError("Specify --ref or --text")
    if not 1 <= args.limit <= 200:
        raise ValueError("Limit must be 1–200")
    hits = []
    for name in ("corpus.sqlite","witnesses.sqlite"):
        if name == "corpus.sqlite" and args.lang not in (None,"pli"):
            continue
        with connect_read(folder/name) as db:
            if name == "corpus.sqlite":
                query = """SELECT 'pali-sutta' collection,'bilara' source,
                (SELECT value FROM metadata WHERE key='commit') revision,
                'root/pli/ms/sutta/'||file path,ref,'pli' language,'original' kind,
                scope,NULL translator,original FROM segments WHERE 1=1"""
            else:
                query = "SELECT collection,source,revision,path,ref,language,kind,scope,translator,original FROM witnesses WHERE 1=1"
            params = []
            if args.ref:
                query += " AND (ref=? OR substr(ref,1,length(?)+1)=?||':')"
                params += [args.ref]*3
            if args.text:
                query += " AND instr(normalized,?)>0"
                params.append(norm(args.text))
            if args.lang and name == "witnesses.sqlite":
                query += " AND language=?"
                params.append(args.lang)
            if args.collection:
                if name == "corpus.sqlite" and args.collection != "pali-sutta":
                    continue
                if name == "witnesses.sqlite":
                    query += " AND collection=?"
                    params.append(args.collection)
            db.row_factory = sqlite3.Row
            for row in db.execute(query+" ORDER BY path,ref LIMIT ?",params+[args.limit+1]):
                hit = dict(row)
                hit["source_url"] = manifest["sources"][hit["source"]]["repository"]+"/blob/"+hit["revision"]+"/"+hit["path"]
                hits.append(hit)
    result={"mode":manifest["mode"],"hits":hits[:args.limit],
                      "truncated":len(hits)>args.limit,
                      "coverage":[{"id":r["id"],"status":r["status"]} for r in manifest["collections"]],
                      "warning":"Candidate hits only; missing hits are not evidence of absence. Inspect full source context, separate editions and assess historical scope."}
    if getattr(args,"graph",None):
        if not args.graph_revision:
            raise ValueError("Supply the expected EBS --graph-revision")
        result["propagation"] = graph_links(args.graph,
            [h["ref"] for h in hits[:args.limit]],args.graph_revision)
    print(json.dumps(result,ensure_ascii=False,indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command",required=True)
    st = commands.add_parser("stage")
    st.add_argument("folder",type=Path)
    st.add_argument("--local",action="store_true")
    b = commands.add_parser("build")
    b.add_argument("--bilara",type=Path,required=True)
    b.add_argument("--output",type=Path,required=True)
    b.add_argument("--local",action="store_true")
    b.add_argument("--sc-data",type=Path)
    b.add_argument("--cbeta",type=Path)
    s = commands.add_parser("search")
    s.add_argument("folder",type=Path)
    s.add_argument("--ref")
    s.add_argument("--text")
    s.add_argument("--lang")
    s.add_argument("--collection")
    s.add_argument("--limit",type=int,default=20)
    s.add_argument("--graph",type=Path,help="Extracted existing research propagation artifact")
    s.add_argument("--graph-revision",help="Expected EBS revision of the propagation graph")
    a = parser.parse_args()
    {"stage":stage,"build":build,"search":search}[a.command](a)


if __name__=="__main__":
    main()
