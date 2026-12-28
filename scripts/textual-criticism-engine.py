#!/usr/bin/env python3
"""Validate curated passage records; report a transparent priorities queue.
Scan the existing EBS corpus SQLite index for lexical leads only.
No automatic dating, doctrinal judgement or changes to concept studies.
"""
import argparse, collections, html, json, pathlib, re, sqlite3, unicodedata
ROOT = pathlib.Path(__file__).resolve().parents[1]
REGISTER = ROOT / "assets/textual-criticism/register.json"
PAGE = ROOT / "textual-criticism.html"
CATEGORIES = {"possible-elaboration", "probable-elaboration", "possible-scholastic-influence",
              "probable-scholastic-influence", "counterevidence", "control", "undetermined"}
REVIEWS = {"identified", "scholar-reported", "translation-checked", "original-excerpt-checked",
           "original-collated"}
PHENOMENA = {"textual-expansion", "semantic-reinterpretation", "functional-shift",
             "narrative-variation", "methodological-control", "undetermined"}
RELATIONS = {"target", "direct-parallel", "related-comparator"}
CHECKED = REVIEWS - {"identified", "scholar-reported"}
PATTERNS = {
    "supramundane": r"\blokuttar\w*",
    "path-factor": r"\bmaggaṅg\w*",
    "discrimination": r"\b\w*vavatthi\w*",
    "vicara-without-vitakka": r"\bavitakk\w*\s+(?:pi\s+)?vicāramatt\w*",
}
def require(condition, msg):
    if not condition:
        raise ValueError(msg)
def nonempty(x):
    return isinstance(x, str) and bool(x.strip())
def url(x):
    return nonempty(x) and x.startswith("https://")
def validate(data):
    require(data["schema"] == 2 and nonempty(data["scope"]), "schema/scope")
    require(data["entries"] and data["sources"], "empty register")
    for key, source in data["sources"].items():
        require(all(nonempty(source.get(k)) for k in ("citation", "review")) and
                url(source.get("url")), "invalid source " + key)
    seen = set()
    for e in data["entries"]:
        i = e["id"]
        require(re.fullmatch(r"TC-\d{3,}", i) and i not in seen, "duplicate/invalid ID " + i)
        seen.add(i)
        require(e["category"] in CATEGORIES and e["stage"] in {"identified", "comparison", "collated"}, i)
        require(all(nonempty(e.get(k)) for k in ("title", "passage", "hypothesis", "next")), i)
        require(e.get("phenomenon") in PHENOMENA, i + ": invalid phenomenon")
        require(all(nonempty(e.get(k)) for k in ("direction", "independence")), i + ": direction/independence")
        for k in ("alternatives", "counterevidence"):
            require(isinstance(e[k], list) and e[k] and all(map(nonempty, e[k])), i + ": missing " + k)
        require(e["witnesses"] and e["scholarship"], i + ": missing evidence")
        pairs = set()
        explicit_relations = any("relation" in w or "tradition" in w for w in e["witnesses"])
        for w in e["witnesses"]:
            key = (w["uid"], w["locator"])
            require(key not in pairs and all(map(nonempty, key)), i + ": duplicated witness")
            pairs.add(key)
            require(url(w["url"]) and w["review"] in REVIEWS and nonempty(w["reading"]), i + ": witness")
            if explicit_relations:
                require(w.get("relation") in RELATIONS and nonempty(w.get("tradition")), i + ": witness relationship/tradition")
            if w["review"] == "original-collated":
                require(nonempty(w.get("edition_revision")) and nonempty(w.get("segment_range")),
                        i + ": full collation requires edition revision and range")
        for s in e["scholarship"]:
            require(s["source"] in data["sources"] and nonempty(s["locator"]) and
                    nonempty(s["claim"]), i + ": scholarship")
        if e["stage"] != "identified":
            require(any(w["review"] in CHECKED for w in e["witnesses"]), i + ": no direct review")
        if e["stage"] == "collated":
            require(all(w["review"] == "original-collated" for w in e["witnesses"]),
                    i + ": incomplete collation")
        if e["category"].startswith("probable"):
            if explicit_relations:
                targets = {w["tradition"] for w in e["witnesses"] if w["review"] in CHECKED
                           and w["relation"] == "target"}
                parallels = {w["tradition"] for w in e["witnesses"] if w["review"] in CHECKED
                             and w["relation"] == "direct-parallel"}
                require(any(a != b for a in targets for b in parallels),
                        i + ": probable needs checked target and direct parallel in distinct transmission groups")
            require(e["stage"] != "identified" and len({w["uid"] for w in e["witnesses"]
                    if w["review"] in CHECKED}) >= 2, i + ": probable needs two checked texts")
    for e in data["entries"]:
        linked = e.get("linked_cases", [])
        require(isinstance(linked, list) and all(nonempty(x) for x in linked),
                e["id"] + ": invalid case links")
        require(len(linked) == len(set(linked)) and all(x in seen and x != e["id"] for x in linked),
                e["id"] + ": broken, duplicate or self case link")
    return dict(entries=len(seen), stages=dict(collections.Counter(e["stage"] for e in data["entries"])),
                categories=dict(collections.Counter(e["category"] for e in data["entries"])),
                phenomena=dict(collections.Counter(e["phenomenon"] for e in data["entries"])))
def scan(index, collection):
    db = sqlite3.connect(pathlib.Path(index).resolve().as_uri() + "?mode=ro", uri=True)
    metadata = dict(db.execute("SELECT key,value FROM metadata"))
    require(re.fullmatch(r"[a-f0-9]{40}", metadata.get("commit", "")), "unpinned source")
    candidates, n, discourses = [], 0, set()
    for ref, file, heading, original in db.execute(
        "SELECT ref,file,heading,original FROM segments WHERE scope='core' AND file LIKE ? ORDER BY id",
        (collection + "/%",)):
        n += 1
        discourses.add(ref.split(":")[0])
        if heading:
            continue
        norm = unicodedata.normalize("NFC", original.lower()).replace("ṃ", "ṁ")
        hits = [k for k, p in PATTERNS.items() if re.search(p, norm)]
        if hits:
            candidates.append(dict(segment=ref, file=file, markers=hits, status="candidate"))
    db.close()
    require(n > 0, "no segments")
    return dict(source="Bilara Pāli", revision=metadata["commit"], collection=collection,
                segments_scanned=n, discourses_scanned=len(discourses), candidates=candidates,
                limits="Lexical leads only. No absence, frequency, chronology or influence inference.")
def render(d):
    validate(d)
    esc = lambda x: html.escape(str(x), quote=True)
    link = lambda u, t: '<a href="' + esc(u) + '">' + esc(t) + '</a>'
    items = lambda vals: '<ul>' + ''.join('<li>'+esc(v)+'</li>' for v in vals) + '</ul>'
    out = ['<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Textual Criticism — Early Buddhism Studies</title><link rel="stylesheet" href="/assets/style.css?v=editorial-3"><link rel="stylesheet" href="/assets/faq.css?v=editorial-1"><link rel="stylesheet" href="/assets/branches-v1.css?v=plain-line-1"><style>.faq-shell article{padding:1.2rem 0;border-bottom:1px solid var(--ebs-line,#ded4c5)}.faq-shell h3{margin:1rem 0 .4rem}.faq-shell li{margin:.4rem 0}.faq-shell p{max-width:76ch}</style></head><body data-branch="blossom"><header>EARLY BUDDHISM STUDIES</header><main class="faq-shell"><a class="faq-back" href="/research.html">Research Findings</a><div class="faq-hero"><h1>Textual Criticism</h1><p>Abhidhamma influence and textual stratification</p></div><p>'+esc(d["scope"])+'</p><p>Assessments apply only to the named passage. A comparison may still be provisional; only a pinned original-language collation qualifies as collated. See <a href="/project-guide.html#textual-criticism">Project Guide</a>.</p><nav aria-label="Cases"><ul>'+''.join('<li><a href="#'+e["id"]+'">'+esc(e["title"])+'</a></li>' for e in d["entries"])+'</ul></nav>']
    for e in d["entries"]:
        out.append('<article id="'+e["id"]+'"><h2>'+esc(e["title"])+'</h2><p><strong>'+esc(e["id"]+' · '+e["category"].replace("-"," ")+' · '+e["stage"])+'</strong></p><p>'+esc(e["passage"])+'</p><p><strong>Phenomenon:</strong> '+esc(e["phenomenon"].replace("-"," "))+'<br><strong>Historical direction:</strong> '+esc(e["direction"])+'<br><strong>Witness independence:</strong> '+esc(e["independence"])+'</p><h3>Primary-text evidence and verification status</h3><ul>')
        for w in e["witnesses"]:
            out.append('<li>'+link(w["url"],w["uid"]+' · '+w["locator"])+' — '+esc(w["review"]+(' · '+w["relation"]+' / '+w["tradition"] if "relation" in w else ' · relationship audit pending')+': '+w["reading"])+'</li>')
        out.append('</ul><h3>Published scholarship</h3><ul>')
        for s in e["scholarship"]:
            src=d["sources"][s["source"]]
            out.append('<li>'+link(src["url"],src["citation"])+' ('+esc(s["locator"])+'): '+esc(s["claim"])+'</li>')
        out.append('</ul>')
        if e.get("linked_cases"):
            out.append('<p><strong>Related research cases:</strong> '+', '.join(link('#'+x,x) for x in e["linked_cases"])+'</p>')
        out.append('<h3>EBS working assessment</h3><p>'+esc(e["hypothesis"])+'</p><h3>Alternative explanations</h3>'+items(e["alternatives"])+'<h3>Counterevidence and limits</h3>'+items(e["counterevidence"])+'<h3>Next review</h3><p>'+esc(e["next"])+'</p></article>')
    out.append('<h2>Source review coverage</h2><ul>'+''.join('<li>'+link(s["url"],s["citation"])+': '+esc(s["review"])+'</li>' for s in d["sources"].values())+'</ul></main><script defer src="/assets/site-navigation.js?v=participate-dismiss-18"></script><script type="module" src="/assets/research-feedback.mjs?v=participate-dismiss-18"></script></body></html>')
    return "\n".join(out)+"\n"
def main():
    p=argparse.ArgumentParser()
    p.add_argument("command",choices=["validate","render","check-page","scan"])
    p.add_argument("index",nargs="?")
    p.add_argument("--collection",choices=["dn","mn","sn","an"],default="mn")
    a=p.parse_args()
    if a.command=="scan":
        require(a.index,"index required")
        result=scan(a.index,a.collection)
    else:
        d=json.loads(REGISTER.read_text(encoding="utf-8"))
        result=validate(d)
        if a.command=="render":
            PAGE.write_text(render(d),encoding="utf-8")
        elif a.command=="check-page":
            require(PAGE.read_text(encoding="utf-8")==render(d),"stale generated page")
    print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=="__main__":
    main()
