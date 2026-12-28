#!/usr/bin/env python3
"""Render the introductory EBS collection guides and their search index; no model calls."""
import argparse, html, json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "_collections/manifest.json"
PREFIX = "/texts/collections/"
def esc(s): return html.escape(s, quote=True)
def link(page): return PREFIX + page["slug"] + ".html"
def section(id, heading, body):
    return f'<section class="ts-section" id="{esc(id)}"><h2>{esc(heading)}</h2>{body}</section>\n'
def wrap(title, subtitle, desc, back, eyebrow, toc, body):
    nav = '<nav class="ebs-section-nav ts-reading-nav" aria-label="On this page"><ul class="ebs-section-nav-list">' + ''.join(f'<li><a href="#{esc(i)}">{esc(t)}</a></li>' for i,t in toc) + '</ul></nav>' if toc else ''
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} — Early Buddhism Studies</title><meta name="description" content="{esc(desc)}">
<link rel="stylesheet" href="/assets/branches-v1.css?v=plain-line-1"><link rel="stylesheet" href="/assets/style.css?v=open-editorial-1"><link rel="stylesheet" href="/assets/text-studies.css?v=1"><link rel="stylesheet" href="/assets/collection-guide.css?v=2">
</head><body data-branch="lotus" class="text-studies-page collection-guide-page"><header>EARLY BUDDHISM STUDIES</header>
<main class="text-studies-shell collection-guide-shell">
<a class="ts-back" href="{back[0]}">← {esc(back[1])}</a>
<section class="ts-hero"><div class="ts-kicker">{esc(eyebrow)}</div><h1>{esc(title)}</h1><p class="ts-lead">{esc(subtitle)}</p></section>
{nav}
{body}
<footer class="ts-foot"><a href="/texts/library.html">Early Buddhist Texts</a> · <a href="/texts/sutta-studies.html">Textual Studies</a> · <a href="/project-guide.html#texts">Project Guide</a></footer>
</main><script type="module" src="/assets/study-account.js?v=participate-dismiss-18"></script><script src="/assets/site-breadcrumb.js?v=participate-dismiss-18"></script><script defer src="/assets/site-navigation.js?v=participate-dismiss-18"></script></body></html>
"""
def outputs():
    data=json.loads(DATA.read_text(encoding="utf-8")) 
    pages=data["pages"]
    by={p["slug"]:p for p in pages}
    def entries(slugs):
        return '<div class="collection-links">' + ''.join(f'<div class="collection-entry"><h3><a href="{link(by[s])}">{esc(by[s]["title"])}</a></h3><p>{esc(by[s]["desc"])}</p></div>' for s in slugs) + '</div>'
    landing_sections=[
        ("orientation","A guide to the early literature", '<p>How did the early teachings come to be organized into the textual collections we know today? What did each collection emphasize, which audiences appear in its discourses, and which older structures may still be discernible?</p><p>This section examines the collections themselves and their historical development. It complements source libraries such as <a href="https://suttacentral.net/discourses">SuttaCentral</a>: we summarize, compare and comment on early material, not republish a complete corpus of originals and translations. The opening guides are introductory, drawing on existing EBS work and attributed comparative scholarship. They are not finished collection-wide research.</p>'),
        ("history","Formation and transmission", entries(["formation","angas","uddana"])),
        ("collections","The discourse collections", entries(["digha","majjhima","samyutta","anguttara","khuddaka"])),
        ("vinaya","The Vinaya collections", '<p><a href="/texts/collections/vinaya.html">Overview of the Vinaya collections</a> — discipline, communal procedures and the conditions for the spiritual training.</p><div class="collection-related"><a href="/texts/collections/vinaya.html#character">Structure and contents</a><a href="/texts/collections/vinaya.html#traditions">The Vinaya traditions</a><a href="/texts/collections/vinaya.html#comparative">Comparative Vinaya studies</a><a href="/texts/collections/vinaya.html#historical">Historical development</a></div>'),
        ("other","Manuscripts and textual witnesses", '<p><a href="/texts/collections/witnesses.html">Explore the surviving textual witnesses</a> — manuscripts, fragments, translations and their importance for comparison and reconstruction.</p>'),
        ("research","Comparative collection research",entries(["comparative-collections"])+'<p>Follow the working questions, the evidence needed to test them, and the distinctions between attested textual features and proposed historical reconstruction. See also <a href="/history/">History of Early Buddhism</a> and <a href="/texts/comparative-studies.html">Early Text Comparisons</a>.</p>'),
        ("catalogue","Annotated text catalogue",'<p>Browse collections, existing guides to individual discourses, their audiences and settings, links to primary editions and the status of parallel comparison. The existing DN register contains introductory entries for all 34 discourses; the MN register currently contains 10 introductory drafts. The other collection guides do not yet have complete discourse registers.</p><div class="collection-links"><div class="collection-entry"><h3><a href="/texts/catalogue.html">Annotated Text Catalogue</a></h3><p>All existing collection and witness directories, including original-source links.</p></div><div class="collection-entry"><h3><a href="/texts/dn.html">Dīgha Nikāya register</a></h3><p>34 introductory discourse summaries.</p></div><div class="collection-entry"><h3><a href="/texts/mn.html">Majjhima Nikāya register</a></h3><p>10 introductory draft summaries.</p></div></div>')]
    body=''.join(section(*s) for s in landing_sections)
    yield "texts/library.html",wrap("Early Buddhist Texts","The collections, their contents and their historical formation.","A research-based introduction to the discourse and Vinaya collections, aṅga classifications, oral transmission, and the annotated catalogue.",("/texts/sutta-studies.html","Textual Studies"),"Textual Studies · The early literature",[(i,t) for i,t,_ in landing_sections],body)
    for p in pages:
        body='<p class="ts-status collection-scope">Introductory collection guide · Selected EBS studies and comparative scholarship · Coverage not exhaustive · 28 December 2026</p>'+''.join(section(*s) for s in p["sections"])
        body+=section("related-guides","Continue exploring",'<div class="collection-related"><a href="/texts/library.html">All collection guides</a><a href="/texts/catalogue.html">Annotated Text Catalogue</a><a href="/texts/collections/comparative-collections.html">Comparative Collection Studies</a><a href="/history/">History of Early Buddhism</a></div>')
        yield "texts/collections/"+p["slug"]+".html",wrap(p["title"],p["subtitle"],p["desc"],("/texts/library.html","Early Buddhist Texts"),"Early Buddhist Texts · Collection studies",[(i,t) for i,t,_ in p["sections"]],body)
    index=[{"title":p["title"],"href":link(p),"description":p["desc"],"kind":"Collection guide"} for p in pages]
    index.append({"title":"Annotated Text Catalogue","href":"/texts/catalogue.html","description":"Collection directory, existing discourse registers and source editions.","kind":"Text catalogue"})
    yield "assets/collection-guide-index.json",json.dumps(index,ensure_ascii=False,indent=2)+"\n"
def main():
    parser=argparse.ArgumentParser(description=__doc__); parser.add_argument("--check",action="store_true");args=parser.parse_args()
    errors=[]
    for name,value in outputs():
        path=ROOT/name
        if args.check:
            if not path.exists() or path.read_text(encoding="utf-8")!=value:errors.append(name)
        else:
            path.parent.mkdir(parents=True,exist_ok=True);path.write_text(value,encoding="utf-8")
    if errors: raise SystemExit("Generated files differ: "+", ".join(errors))
    print("Collection guide outputs verified." if args.check else "Collection guides rendered.")
if __name__=="__main__":main()


