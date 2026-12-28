#!/usr/bin/env python3
"""Deterministic EBS translation-policy ratchet and site-wide migration inventory.

This detects visible provenance/translation markers, not translation quality or
uncredited copying.  Existing unresolved translations are fingerprinted, never
relabelled. A new or changed unresolved occurrence fails the gate; removing a
legacy occurrence is allowed. The baseline can only shrink after initial adoption.
"""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from dataclasses import dataclass, asdict
import hashlib
import html
import json
from pathlib import Path
import re
import subprocess
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
BASELINE = "_maintainers/translation-baseline.json"
AUTHOR = re.compile(r"\b(?:Bhikkhu\s+Sujato|Sujato\s*(?:·|\(|translation|English)|Bhikkhu\s+Bodhi|Ṭhānissaro(?:\s+Bhikkhu)?|Thanissaro(?:\s+Bhikkhu)?|Bhikkhu\s+Anālayo|Ñāṇamoli|Nanamoli|Maurice\s+Walshe|I\.?\s*B\.?\s*Horner|K\.?\s*R\.?\s*Norman|John\s+Ireland|Acharya\s+Buddharakkhita)\b", re.I)
EBS = re.compile(r"\bEBS\s+(?:(?:study|draft|literal)\s+)*(?:translation|rendering)\b|\btranslation\s*(?:by|:|·)\s*EBS\b", re.I)
EXTERNAL = re.compile(r"https?://(?:www\.)?suttacentral\.net/[^/\s\"'<>]+/en/(?:sujato|bodhi|thanissaro|anandajoti|suddhaso|nyanamoli|walshe|horner|ireland|buddharakkhita)(?:[\s\"'#<>/?]|$)", re.I)
PRIMARY_LINK = re.compile(r"https?://(?:www\.)?(?:suttacentral\.net/[^\s\"'<>]+|cbetaonline\.dila\.edu\.tw/[^\s\"'<>]+|dhammatalks\.org/suttas/[^\s\"'<>]+|(?:www\.)?accesstoinsight\.org/tipitaka/[^\s\"'<>]+)", re.I)
REFERENCE = re.compile(r"\b(?:DN|MN|SN|AN|Snp|Dhp|Ud|Iti|Thag|Thig|Kp|SĀ²?|MĀ|DĀ|EĀ|T|Kd)\s*\d+(?:[.:]\d+)*(?:\s*[-–]\s*\d+(?:[.:]\d+)*)?", re.I)
EXACT = re.compile(r"(?:[a-z][a-z0-9.\-]+:\d+(?:\.\d+)*|/[a-z0-9.\-]+/(?:pli|lzh|san|xct|pgd|pra)/[^\s\"'<>]+#\d|\b(?:DN|MN|SN|AN|Snp|Dhp|Ud|Iti|Thag|Thig|Kp)\s*\d+(?:\.\d+)*\s*[:§]\s*\d+|\bT\s+\d+\b.{0,70}\d+[abc]\d+|\bD\s+\d+\b.{0,60}\d+[ab])", re.I)
FIGURE = re.compile(r"<figure\b[^>]*>.*?</figure>", re.I | re.S)
Q = re.compile(r"<blockquote\b([^>]*)>(.*?)</blockquote>", re.I | re.S)
LABEL_PAIR = re.compile(r"<label\b([^>]*)>(.*?)</label>\s*<p\b([^>]*)>(.*?)</p>", re.I | re.S)
DHP = re.compile(r"<div\s+class=[\"']translation[\"']>\s*<div\s+class=[\"']verse-language[\"']>(.*?)</div>\s*<div>(.*?)</div>\s*<a\b[^>]*href=[\"']([^\"]+?)[\"'][^>]*>.*?</a>", re.I | re.S)
ROLE = re.compile(r"\bdata-translation-role\s*=\s*['\"]comparison['\"]", re.I)
EBS_ATTR = re.compile(r"\bdata-translation\s*=\s*['\"]ebs['\"]", re.I)
ORIGINAL_LANG = re.compile(r"\blang\s*=\s*['\"](?:pi|pli|lzh|zh|sa|san|bo|xct|pgd|pra)(?:-[^'\"]+)?['\"]", re.I)
CREDIT = re.compile(r"\b(?:English|translation|rendering)\s*(?:translation\s*)?(?:by|·|:|—)\s*[^<\n]{1,120}", re.I)
SOURCE_SCRIPT = re.compile(r"(?:\b(?:translationCredit|translationSource|translator|translation|english|credit|sourceNote|sourceUrl|name)\s*[:=]|\b(?:English|translation|rendering)\s*(?:by|·|:)|\b(?:credit|note)\s*\+?=)", re.I)

def clean(value: str) -> str:
    return " ".join(unicodedata.normalize("NFC", html.unescape(re.sub(r"<[^>]*>", " ", value))).split())

def digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()[:32]

def ref_of(value: str) -> str:
    anchor = re.search(r"#(dhp\d+:\d+)",value,re.I)
    if anchor: return anchor[1]
    m = re.search(r"(?:data-first=[\"']([^\"]+)|suttacentral\.net/([^/\s\"'<>#]+)(?:/[^\s\"'<>#]+)?(?:#([\d.\-]+))?)", value, re.I)
    if m:
        return m[1] or m[2] + ((":" + m[3]) if m[3] else "")
    m = REFERENCE.search(clean(value))
    return m[0] if m else ""

@dataclass(frozen=True)
class Finding:
    path: str
    kind: str
    reference: str
    fingerprint: str
    preview: str
    line: int
    # fingerprint ignores whitespace/layout and line numbers.  Text or source
    # changes create a new finding; repeated copies count separately.

class Inventory:
    def __init__(self):
        self.findings: list[Finding] = []
        self.totals = Counter()
        self.pages = set()
        self.legacy_body = defaultdict(set)
        self.ebs_claims = defaultdict(set)

    def add(self, path, kind, ref, body, line, credit=""):
        self.totals[kind] += 1
        self.pages.add(path)
        # Exact line indices are advisory only, never the gate key.
        key = digest("\0".join((kind, ref.casefold(), clean(body), clean(credit))))
        self.findings.append(Finding(path, kind, ref, key, clean(body)[:150], line))
        if kind == "legacy_or_unclassified_translation" and ref and len(clean(body).split()) >= 8:
            self.legacy_body[path].add(digest(ref.casefold()+"\0"+clean(body)))

    def ok(self, kind):
        self.totals[kind] += 1

    def classify(self, path, raw, translation, credit, ref, line, attrs=""):
        if not clean(translation):
            return
        named = bool(AUTHOR.search(clean(credit)))
        ext = bool(EXTERNAL.search(credit))
        ebs = bool(EBS.search(clean(credit)) or EBS_ATTR.search(attrs))
        locator = bool(ref and (EXACT.search(raw) or re.search(r"(?:SĀ|MĀ|DĀ|EĀ)\s*\d+\s*(?:§|:)\s*\d+|\bT\s+(?:[IVXLCDM]+|\d+)\s*[,.:]?\s*\d+[abc]\d+|#dhp\d+:\d+",raw,re.I) or re.search(r"\bdata-(?:first|source-revision)=",raw,re.I)))
        if ROLE.search(attrs):
            if (named or ext) and ref and re.search(r"compar",clean(credit),re.I):
                self.ok("explicit_comparison")
            else:
                self.add(path, "invalid_comparison", ref, translation, line, credit)
        elif ebs and not named and not ext:
            if locator and EBS.search(clean(credit)):
                self.ok("ebs_labelled")
                if ref and len(clean(translation).split()) >= 8:
                    self.ebs_claims[path].add(digest(ref.casefold()+"\0"+clean(translation)))
            else:
                self.add(path, "ebs_missing_exact_source", ref, translation, line, credit)
        elif named or ext or CREDIT.search(clean(credit)):
            self.add(path, "legacy_or_unclassified_translation", ref, translation, line, credit)
        else:
            self.add(path, "unmarked_primary_quote", ref, translation, line, credit)

    def html(self, path: str, src: str):
        if path == "dhammapada-study.html":
            # The verse HTML is a migration inventory as well as a no-JS
            # reader. The live reader must not use a published translation as
            # the default when an EBS rendering has not yet been prepared.
            required = ("select.value='ebs'", "EBS translation pending", "Compare · Bhikkhu Sujato",
                        "isEbs:d.querySelector", "if(t==='ebs'){if(isEbs)",
                        'data-dhp-translator="ebs"', "JSON.stringify({p:p.checked,e:e.checked})")
            if not all(token in src for token in required) or "select.value=saved.t" in src:
                self.add(path, "invalid_translation_data", "", "Dhammapada must default to EBS and require explicit selection of published comparisons", 1)
        covered = []
        # Explicit Pāli/English register rows: provenance is the immediately
        # preceding label and original, not the enormous enclosing article.
        prev = None
        for match in LABEL_PAIR.finditer(src):
            label = clean(match[2])
            if re.match(r"^(?:PĀLI|PALI|CHINESE|SANSKRIT|TIBETAN|GĀNDHĀRĪ)\b",label,re.I):
                prev = match
                continue
            if re.match(r"^ENGLISH\b",label,re.I):
                before = prev if prev and not src[prev.end():match.start()].strip() else None
                if before:
                    ref = clean(before[2]).split("·",1)[-1].strip()
                    raw = before[0]+match[0]
                else:
                    ref = ref_of(match[0]); raw = match[0]
                self.classify(path,raw,match[4],label,ref,src.count("\n",0,match.start())+1,match[1])
                covered.append((match.start(),match.end()))
            prev = None
        # Figures: primary-source quoted English vs original-language text,
        # exact EBS attribution, explicitly selected research comparison.
        for m in FIGURE.finditer(src):
            raw=m[0]
            caption=" ".join(re.findall(r"<figcaption\b[^>]*>(.*?)</figcaption>",raw,re.I|re.S))
            # Some source-label paragraphs live inside a paired figure.
            labels=" ".join(re.findall(r"<p\b[^>]*class=[\"'][^\"']*(?:ts-source-label|translation-credit)[^\"']*[\"'][^>]*>(.*?)</p>",raw,re.I|re.S))
            credit=caption+" "+labels
            ref=ref_of(raw)
            qs=[q[2] for q in Q.finditer(raw) if not ORIGINAL_LANG.search(q[1])]
            if not qs:
                qs=re.findall(r'<(?:p|div)\b[^>]*class=["\'][^"\']*(?:ts-english|english-quotation|source-english)[^"\']*["\'][^>]*>(.*?)</(?:p|div)>',raw,re.I|re.S)
            if not qs:
                # Language-background figures use div/Pāli text plus an English paragraph.
                pair=re.search(r'<(?:p|div)\b[^>]*lang=["\']en["\'][^>]*>(.*?)</(?:p|div)>',raw,re.I|re.S)
                if pair:qs=[pair[1]]
            if not qs:continue
            if not (PRIMARY_LINK.search(raw) or (ref and (ORIGINAL_LANG.search(raw) or AUTHOR.search(clean(credit)) or EBS.search(clean(credit))))):
                continue
            self.classify(path,raw," ".join(qs),credit,ref,src.count("\n",0,m.start())+1,raw.split(">",1)[0])
            covered.append((m.start(),m.end()))
        # Dhammapada verses are static translations, not figure elements.
        for m in DHP.finditer(src):
            ref=ref_of(m[3])
            self.classify(path,m[0],m[2],m[1],ref,src.count("\n",0,m.start())+1,
                          'data-source-revision="present"' if EBS.search(m[1]) and '/pli/ms#' in m[3] else "")
            covered.append((m.start(),m.end()))
        # A standalone attributed primary blockquote may have a following citation.
        covered.sort(); k=0
        for m in Q.finditer(src):
            while k<len(covered) and covered[k][1]<=m.start():k+=1
            if k<len(covered) and covered[k][0]<=m.start()<covered[k][1]:continue
            if ORIGINAL_LANG.search(m[1]):continue
            context=src[max(0,m.start()-280):min(len(src),m.end()+350)]
            if not PRIMARY_LINK.search(context):continue
            ref=ref_of(context)
            # Do not assume nearby prose is an author credit; this is a manual candidate.
            cite=" ".join(re.findall(r"<(?:cite|footer)\b[^>]*>(.*?)</(?:cite|footer)>",m[2],re.I|re.S))
            body=re.sub(r"<(?:cite|footer)\b[^>]*>.*?</(?:cite|footer)>","",m[2],flags=re.I|re.S)
            self.classify(path,context,body,cite,ref,src.count("\n",0,m.start())+1,m[1])
        # Ordinary bibliography and source navigation stay visible and credited:
        # they are not presumed to be copied translations.
        self.totals["external_source_links"]+=len(EXTERNAL.findall(src))

    def script(self,path,src):
        if path=="assets/white-lotus.js":
            fallback=re.search(r"const fallback=\[(.*?)\n\];",src,re.S)
            if not fallback:
                self.add(path,"invalid_translation_data","","Missing quotation fallback",1)
            else:
                for line in fallback[1].splitlines():
                    if line.strip() and ("EBS translation" not in line or EXTERNAL.search(line) or AUTHOR.search(line)):
                        self.add(path,"legacy_or_unclassified_translation",ref_of(line),line,1)
            if "textContent.includes('EBS translation')" not in src:
                self.add(path,"invalid_translation_data","","Homepage fetch does not enforce EBS translation",1)
            return
        if path=="assets/voices-of-awakening.js":
            try:
                a=json.JSONDecoder().raw_decode(src.split("const anthology = ",1)[1])[0]
                for e in a["entries"]:
                    if e.get("translation")=="ebs" and e.get("first") and e.get("last") and all(len(b.get("pi",[]))==len(b.get("en",[])) and b.get("en") for b in e["blocks"]):
                        self.ok("ebs_labelled")
                    else:
                        self.add(path,"unmarked_primary_quote",e.get("id",""),json.dumps(e.get("blocks"),ensure_ascii=False),1)
            except (ValueError,KeyError,IndexError,TypeError):
                self.add(path,"invalid_translation_data","","Voices anthology cannot be parsed",1)
            return
        if path=="pali/pericopes/translations.js":
            try:
                a=json.JSONDecoder().raw_decode(src.split("window.pericopeTranslationsData=",1)[1])[0]
                # The selectable translations are comparison material only. Enforce
                # explicit selection on every page, including previously stored preference.
                valid="select.value='ebs';" in src and "Compare · " in src and "read('ebs-pericope-translation-v2')" not in src and "save('ebs-pericope-translation-v2'" not in src
                for slug,e in a.items():
                    if valid and e.get("name") and e.get("source") and e.get("segments") and e.get("lines"):
                        self.ok("explicit_comparison")
                    else:self.add(path,"legacy_or_unclassified_translation",slug,json.dumps(e,ensure_ascii=False),1)
            except (ValueError,KeyError,IndexError,TypeError):
                self.add(path,"invalid_translation_data","","Pericope comparison data cannot be parsed",1)
            return
        if path=="assets/ebs-study-translations.json":
            try:
                d=json.loads(src)
                valid=bool(re.fullmatch(r"[a-f0-9]{40}",d.get("sourceRevision","")))
                for e in d["entries"]:
                    if valid and all(e.get(k) for k in ("first","last","original","english","origin")):
                        self.ok("ebs_reuse_registry")
                    else:self.add(path,"invalid_translation_data",e.get("first",""),json.dumps(e,ensure_ascii=False),1)
            except (ValueError,KeyError,IndexError,TypeError):
                self.add(path,"invalid_translation_data","","EBS reuse registry cannot be parsed",1)
            return
        # Course and reader data can be JS objects rather than HTML. Do not
        # classify plain URLs or scholarly bibliography as displayed translations.
        # A content-bearing credit, source excerpt, or default rendering is
        # flagged at bounded-line granularity for human review.
        shared_legacy = bool(AUTHOR.search(src) and re.search(r"\btranslationCredit\s*:",src))
        for n,line in enumerate(src.splitlines(),1):
            if len(line)>200000:continue # generated indexes, not reading units
            if AUTHOR.search(line) and SOURCE_SCRIPT.search(line):
                if "comparison" in line.lower() and ("only" in line.lower() or "role:" in line.lower()):
                    self.ok("explicit_comparison")
                else:self.add(path,"script_translation_review",ref_of(line),line,n)
            elif EXTERNAL.search(line) and re.search(r"\b(?:translationCredit|translationSource|translator|translation|english|credit|sourceUrl)\s*[:=]",line,re.I):
                self.add(path,"script_translation_review",ref_of(line),line,n)
            elif shared_legacy and re.search(r"\btranslation\s*:\s*[^,]+",line,re.I):
                self.add(path,"script_translation_review",ref_of(line),line,n)

def eligible(p:Path,root:Path):
    rel=p.relative_to(root)
    return not any(x.startswith((".", "_")) for x in rel.parts) and rel.parts[0] not in {"scripts","node_modules"} and "preview" not in p.stem.lower()

def scan(root:Path):
    iv=Inventory()
    for p in sorted(root.rglob("*")):
        if not p.is_file() or p.suffix.lower() not in {".html",".js",".mjs",".json"} or not eligible(p,root):continue
        rel=p.relative_to(root).as_posix()
        if p.suffix.lower()==".html":
            iv.html(rel,p.read_text(encoding="utf-8"))
        elif rel in {"assets/ebs-study-translations.json","assets/voices-of-awakening.js","assets/white-lotus.js","pali/pericopes/translations.js"}:
            iv.script(rel,p.read_text(encoding="utf-8"))
        else:
            # Exclude very large corpus/lookup/search indexes, which do not
            # choose a visitor's displayed translation. Explicit reader
            # schemas are handled above and in the language inventory.
            if p.stat().st_size>3_000_000:continue
            src=p.read_text(encoding="utf-8")
            if AUTHOR.search(src) or EXTERNAL.search(src):iv.script(rel,src)
    return iv

def counts(iv):
    result=defaultdict(Counter)
    for f in iv.findings:result[f.path][f.fingerprint]+=1
    return {p:dict(sorted(c.items())) for p,c in sorted(result.items())}

def excess(current,allowed):
    return [(p,k,n-allowed.get(p,{}).get(k,0)) for p,values in current.items() for k,n in values.items() if n>allowed.get(p,{}).get(k,0)]

def read_baseline(p):
    data=json.loads(p.read_text(encoding="utf-8"))
    if data.get("schema")!=1 or not isinstance(data.get("allowances"),dict):raise ValueError("Invalid translation baseline")
    return data["allowances"]

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root",type=Path,default=ROOT)
    parser.add_argument("--baseline",type=Path)
    parser.add_argument("--report",type=Path)
    parser.add_argument("--bootstrap",action="store_true",help="Initial inventory only; refuse to overwrite a baseline")
    parser.add_argument("--prune",action="store_true",help="Remove resolved baseline allowances; cannot add allowances")
    parser.add_argument("--against",help="Git revision of preceding baseline; blocks enlargement")
    args=parser.parse_args()
    root=args.root.resolve();base=args.baseline or root/BASELINE
    iv=scan(root);current=counts(iv)
    if args.bootstrap:
        if base.exists():parser.error("Baseline already exists; use --prune, not --bootstrap")
        base.parent.mkdir(parents=True,exist_ok=True)
        base.write_text(json.dumps({"schema":1,"allowances":current,"legacy_text":{p:sorted(v) for p,v in iv.legacy_body.items()},"initial_ebs_claims":{p:sorted(iv.ebs_claims[p]&v) for p,v in iv.legacy_body.items() if iv.ebs_claims[p]&v}},ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    baseline_doc=json.loads(base.read_text(encoding="utf-8"))
    allowed=read_baseline(base)
    new=excess(current,allowed)
    relabelled=[]
    for path, hashes in iv.ebs_claims.items():
        for h in hashes & set(baseline_doc.get("legacy_text",{}).get(path,[])) - set(baseline_doc.get("initial_ebs_claims",{}).get(path,[])):
            relabelled.append((path,h))
    enlargement=[]
    if args.against:
        r=subprocess.run(["git","-C",str(root),"show",args.against+":"+BASELINE],capture_output=True,text=True)
        if r.returncode==0:
            previous=json.loads(r.stdout)["allowances"]
            enlargement=excess(allowed,previous)
        else:
            # Only the bootstrap commit may introduce the baseline. An
            # unavailable parent commit is not permission to bypass comparison.
            chk=subprocess.run(["git","-C",str(root),"cat-file","-e",args.against+"^{commit}"],capture_output=True)
            if chk.returncode:raise SystemExit("Previous revision unavailable; fetch it before checking translation policy.")
    if args.prune:
        if new or relabelled:raise SystemExit("Cannot prune: unresolved new translations must be reviewed first.")
        baseline_doc["allowances"]=current
        base.write_text(json.dumps(baseline_doc,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    newkeys={(p,k) for p,k,_ in new}
    sites=defaultdict(Counter)
    for f in iv.findings:sites[f.path.split("/")[0] if "/" in f.path else "root"][f.kind]+=1
    report={"schema":1,"counts":dict(iv.totals),"unresolved":len(iv.findings),"affected_files":len(iv.pages),
            "by_area":{k:dict(v) for k,v in sorted(sites.items())},"new":[asdict(f) for f in iv.findings if (f.path,f.fingerprint) in newkeys],
            "baseline_enlargement":enlargement,"possible_relabelling":relabelled,"migration_queue":[asdict(f) for f in iv.findings]}
    if args.report:
        args.report.parent.mkdir(parents=True,exist_ok=True)
        args.report.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k not in {"migration_queue","new","baseline_enlargement"}},ensure_ascii=False,indent=2))
    for f in report["new"][:35]:print(f'::error file={f["path"]},line={f["line"]}::{f["kind"]}: {f["reference"]} {f["preview"]}')
    if enlargement:print("::error::Translation baseline grew; review and migrate instead of adding exemptions.")
    for path,h in relabelled:print(f"::error file={path}::Possible relabelling of unchanged legacy translation ({h}); inspect original and resolve provenance.")
    print(f"Translation policy: {len(new)} new fingerprint(s), {len(enlargement)} new baseline allowances. Existing findings are not a claim of fully migrated content.")
    return int(bool(new or enlargement or relabelled))

if __name__=="__main__":
    sys.exit(main())
