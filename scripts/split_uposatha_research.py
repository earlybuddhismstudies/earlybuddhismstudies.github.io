"""Generate Uposatha's textbook, research and source views from the existing archive.
No AI calls; render_uposatha.py invokes this after updating reviewed records.
"""
from pathlib import Path
import re, html, sys, json
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'study/uposatha'
ENTRY = '<script data-ebs-concept-entry>if(!location.hash&&new URLSearchParams(location.search).get("view")!=="research"){location.replace(new URL("article.html"+location.search,location.href));}</script>'
def ids(value):
    return re.findall(r'\bid="([^"]+)"', value)
def build(archive):
    # The canonical landing page is maintained by the shared template synchronizer.
    # Derive the exact same version for all known presentation assets; retain
    # independent dictionary/data versions and preserve all text and source links.
    version_match = re.search(r'<meta name="ebs-template-version" content="([A-Za-z0-9._-]+)">', archive)
    if not version_match:
        raise ValueError("Missing authoritative Uposatha template version")
    version = version_match[1]
    template_assets = {"/" + path for path in json.loads(
        (ROOT / 'scripts/template-rules.json').read_text())['templates'][0]['assets']}
    def version_tags(value):
        return re.sub(r'(<(?:link|script)\b[^>]*?\b(?:href|src)=")(/assets/[a-z0-9-]+\.(?:css|js))(?:\?[^"]*)?(")',
                      lambda m: m[1]+m[2]+'?v='+version+m[3] if m[2] in template_assets else m[0],
                      value)
    body = archive.split('<article>',1)[1].rsplit('</article>',1)[0]
    def at(id): return body.index('<section id="'+id+'">')
    research = body[:at('lexical-analysis')] + body[at('research-findings'):at('research-coverage')] + body[at('related-concepts'):]
    sources = body[at('lexical-analysis'):at('research-findings')] + body[at('research-coverage'):at('related-concepts')]
    original_ids = set(ids(body))
    assert set(ids(research)) | set(ids(sources)) == original_ids
    assert not set(ids(research)) & set(ids(sources))
    dest = {**{i:'research' for i in ids(research)}, **{i:'sources' for i in ids(sources)}}
    def route(value, kind):
        return re.sub(r'href="#([^"]+)"', lambda m: ('href="'+dest[m[1]]+'.html#'+m[1]+'"') if m[1] in dest and dest[m[1]]!=kind else m[0],value)
    fam = re.findall(r'<h3><a href="#(def-[^"]+)">([^<]+)</a></h3><p>(.*?)</p>',research,re.S)
    assert fam and set(x[0] for x in fam) == {i for i in ids(sources) if i.startswith('def-')}
    # Like the reference reader, keep the full family summaries visible and
    # allow the reader to expand an already reviewed original passage in place.
    profile = json.loads((ROOT/'scripts/concept-definitions/uposatha.json').read_text())
    family_records = {f['id']:f['records'] for f in profile['families']}
    assert set(family_records) == {f[0] for f in fam}
    def representative(id):
        record = family_records[id][0]
        if id == 'def-eight':
            record = family_records[id][1]  # the first actual factor, not only the framing question
        if id == 'def-ceremony':
            # This already reviewed Tibetan passage has an exact folio locator.
            # The Chinese records remain accessible in the complete family catalogue.
            record = next(r for r in family_records[id] if r.startswith('UPO-T'))
        match = re.search(r'<details id="'+record+r'"[^>]*>.*?(<figure class="ebs-source-passage">.*?</figure>)(.*?)</details>',sources,re.S)
        assert match, record
        context = re.search(r'<p><strong>Context and limits:</strong>.*?</p>',match[2],re.S)
        assert context, record
        return ('<details class="ebs-research-detail"><summary>Read representative source passage</summary>'
                +match[1]+context[0]+f'<p><a href="sources.html#{record}">Open complete source record</a></p></details>')
    rows = ''.join(f'<tr><th scope="row"><a href="sources.html#{id}">{title}</a></th><td>{p}{representative(id)}</td></tr>' for id,title,p in fam)
    table = '<div class="ebs-editorial-table-wrap"><table class="ebs-editorial-table"><caption>All '+str(len(fam))+' currently identified definition and context families</caption><thead><tr><th scope="col">Form or usage</th><th scope="col">Explanation and representative evidence</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
    eight = re.search(r'<div class="ebs-editorial-table-wrap"><table class="ebs-editorial-table"><caption>The eight factors.*?</table></div>',research,re.S)[0]
    article = (ROOT/'scripts/uposatha-reference.html').read_text().replace('<!-- DEFINITION_TABLE -->',table).replace('<!-- EIGHT_TABLE -->',route(eight,'article'))
    article=article.replace("<!-- MN7_REVIEW -->",(ROOT/"scripts/uposatha-mn7.fragment").read_text().strip())
    def quote(m):
        id=m[1]
        f=re.search(r'<details id="'+id+r'"[^>]*>.*?(<figure class="ebs-source-passage">.*?</figure>)',sources,re.S)
        assert f, id
        return f[1]
    article=re.sub(r'<!-- QUOTE (UPO-[A-Z]\d+) -->',quote,article)
    research=route(research,'research')
    sources=route(sources,'sources')
    links=[('research.html#definitions','Detailed definitions'),('research.html#eight-factors','Eight factors and textual variants'),('research.html#recollection','Recollection and gladness'),('research.html#calendar-and-community','Calendar and communal observance'),('research.html#results-and-release','Results and liberation'),('research.html#research-findings','Research findings'),('sources.html#definition-catalogue','Full definition catalogue'),('sources.html#unique-formulations','Source extracts and translations'),('sources.html#occurrence-register','Occurrence register'),('sources.html#comparative-studies','Comparative studies'),('sources.html#lexical-analysis','Lexical analysis'),('sources.html#research-coverage','Coverage and limitations'),('register.html','Source-by-source register'),('review-notes.md','Separate source reviews'),('reproduce.md','Reproduce the corpus search'),('index.html?view=research','Complete archival study')]
    def linklist(items): return '<ul>'+''.join(f'<li><a href="{u}">{t}</a></li>' for u,t in items)+'</ul>'
    # The approved Ānāpānasati reader presents one article, not two competing
    # levels of study. Its supporting material is grouped as source data.
    documentation = [
        ('sources.html#definition-catalogue','Full definition catalogue','Classification and source mapping for the '+str(len(fam))+' definition and context families.'),
        ('sources.html#unique-formulations','Original texts and aligned formulations','Original wording, existing EBS working translations and editorial notes.'),
        ('sources.html#occurrence-register','Occurrence register','Indexed textual occurrences and reference locations.'),
        ('sources.html#lexical-analysis','Lexical analysis','Word forms, editions and terminology.'),
        ('sources.html#comparative-studies','Comparative studies','Detailed parallel alignment and transmission evidence.'),
        ('sources.html#research-coverage','Research coverage and limits','Search scope, verification methods, unresolved candidates and limits.')
    ]
    doc_links = [(url,label) for url,label,_ in documentation]
    def disclosure(label, body):
        return '<details class="ana-inline-evidence"><summary>'+label+'</summary>'+body+'</details>'
    doc_details = ''.join(disclosure(label,'<p>'+desc+'</p><p><a href="'+url+'">Open complete register</a></p>') for url,label,desc in documentation)
    # Keep every existing archive link reachable, but not as a second reader.
    archive_details = disclosure('Supplementary evidence and review records','<p>Detailed textual arguments and reproducibility records remain available for source verification.</p>'+linklist(links[:6]+links[12:]))
    article += '<section id="explore-research"><h2>Research documentation</h2><p>The article contains the substantive findings, comparisons and unresolved questions. The source register preserves the underlying multilingual records, original wording, editorial notes and corpus coverage.</p>'+doc_details+archive_details+'</section>'
    def nav(rows):
        return '<nav aria-label="Article contents"><ol class="toc">'+''.join(f'<li><a href="#{id}">{title}</a></li>' for id,title in rows)+'</ol></nav>'
    article_toc=re.findall(r'<section id="([^"]+)"><h2>(.*?)</h2>',article)
    rtoc=[('concept-overview','Overview'),('definitions','Definitions'),('eight-factors','Eight factors'),('recollection','Five recollections'),('loving-kindness','Loving-kindness'),('calendar-and-community','Calendar and community'),('results-and-release','Results and liberation'),('protection-and-conduct','Protection and conduct'),('always-uposatha','Always uposatha'),('practice-outline','Practice outline'),('research-findings','Research findings'),('related-concepts','Related concepts')]
    stoc=[('lexical-analysis','Lexical analysis'),('definition-catalogue','Full definition catalogue'),('unique-formulations','Source formulations'),('occurrence-register','Occurrence register'),('comparative-studies','Comparative studies'),('research-coverage','Research coverage')]
    count=re.search(r'(\d+) numbered source extracts',sources)[1]
    def shell(kind, title, subtitle, toc, content):
        rail='<aside id="page-links" class="evidence-rail" aria-labelledby="evidence-title"><div class="evidence-header"><h2 id="evidence-title">Explore the research</h2><p class="evidence-caption">'+str(len(fam))+' definition and context families · '+count+' source extracts. Review limits disclosed.</p><a class="evidence-button" href="'+('research.html' if kind=='article' else 'article.html')+'">'+('Read the detailed study' if kind=='article' else 'Read the Concept Study')+'</a></div><nav class="rail-desktop" aria-label="Research materials"><div class="evidence-group"><h3>Detailed research</h3>'+linklist(links[:6])+'</div><div class="evidence-group"><h3>Original texts and registers</h3>'+linklist(links[6:])+'</div></nav><details class="rail-mobile"><summary>Explore the research</summary><nav aria-label="Research materials">'+linklist(links)+'</nav></details></aside>'
        # Match the research-documentation rail of the approved reference article.
        # Research and source views keep their independent archival navigation.
        if kind=='article':
            grouped='<div class="evidence-group">'+linklist(doc_links)+'</div>'
            rail='<aside id="page-links" class="evidence-rail" aria-labelledby="evidence-title"><div class="evidence-header"><h2 id="evidence-title">Research documentation</h2><p class="evidence-caption">Original texts, registers and research limits.</p><a href="#explore-research" class="evidence-button">Explore the source data</a></div><nav class="rail-desktop" aria-label="Research materials">'+grouped+'</nav><details class="rail-mobile"><summary>Research documentation</summary><nav aria-label="Research materials">'+grouped+'</nav></details></aside>'
        # Shared magazine layout; use the current registry image for the article.
        if kind=='article':
            opening_art='<figure class="concept-magazine-illustration"><img class="concept-magazine-art" src="/assets/lotus/concepts/uposatha.webp" alt="A laywoman listens to a seated monk beneath a full moon." data-concept-opening-art="shared" data-lotus-ink="native" loading="eager" decoding="async"><figcaption>Symbolic illustration of lay observance and instruction; compare <a href="https://suttacentral.net/an7.52/pli/ms#1.5">AN 7.52</a>.</figcaption></figure>'
            content=content.replace('<p class="lead">','<div class="ebs-prose-illustrated ebs-prose-flow ebs-prose-flow--opening">'+opening_art+'<p class="concept-magazine-lead">',1)
            # The opening quotation is a separate full-width reading passage,
            # not part of the text wrapped around the opening illustration.
            assert content.count('<!-- OPENING_END -->') == 1
            content=content.replace('<!-- OPENING_END -->','</div>',1)
            content=re.sub(r'<section id="([^"]+)">',lambda m:'<section id="'+m[1]+'" class="concept-magazine-chapter'+(' concept-magazine-overview' if m[1]=='overview' else '')+'">',content)
            content=content.replace('class="ebs-editorial-table-wrap"','class="ebs-editorial-table-wrap concept-magazine-table-scroll" tabindex="0" role="region" aria-label="Study table"').replace('class="ebs-editorial-table"','class="ebs-editorial-table concept-magazine-table"')
        classes='concept-article-page'+(' concept-magazine-page' if kind=='article' else '')
        artclass=' class="concept-magazine-article"' if kind=='article' else ''
        styles_version=version
        result=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} — Early Buddhism Studies</title><meta name="ebs-derived-concept-view" content="{kind}"><meta name="ebs-template-version" content="{version}"><link rel="stylesheet" href="/assets/branches-v1.css?v=plain-line-1"><link rel="stylesheet" href="/assets/dictionary.css?v=editorial-2"><link rel="stylesheet" href="/assets/concept-article.css?v={styles_version}"><link rel="stylesheet" href="/assets/concept-magazine.css?v={styles_version}" data-concept-magazine-style><link rel="stylesheet" href="/assets/sequence-diagrams.css?v=2"></head><body data-branch="bodhi" class="{classes}"><header><div class="bar"><a href="/" class="brand">Early Buddhism Studies</a><nav class="headnav" aria-label="Site navigation"><a href="/concepts.html">Concept Studies</a><a href="/research.html">Research Findings</a></nav></div></header><div class="wrap"><aside class="sidebar"><p class="label">On this page</p>{nav(toc)}</aside><main id="top"><div class="article-heading concept-magazine-masthead"><p class="crumb"><a href="/">Home</a> / <a href="/concepts.html">Concept Studies</a> / <a href="article.html">Uposatha</a></p><p class="eyebrow">Concept Studies{' · Research' if kind!='article' else ''}</p><h1>{title}</h1><p class="subtitle">{subtitle}</p></div>{rail}<div class="article-flow study-view reader-article"><details class="mobile-toc"><summary>Contents</summary>{nav(toc)}</details><article{artclass}>{content}</article><footer class="article-end"><p>Early Buddhism Studies · Concept Studies · Source-based research in development, not independently specialist-reviewed. <a href="/project-guide.html#ai">About the research process</a>.</p><a href="article.html">Concept Study</a> · <a href="#top">Back to top</a> · <a href="/concepts.html">Concept Studies</a></footer></div></main></div><script src="/assets/site-breadcrumb.js?v=1.0.1-0f0c52e42c2884cf"></script><script defer src="/assets/site-navigation.js?v={styles_version}"></script><script type="module" src="/assets/concept-article-layout.js?v=1.0.1-0f0c52e42c2884cf"></script><script defer src="/assets/concept-dictionary-v2.js?v=20261205-2"></script><script type="module">
const hash=location.hash;
if(hash){{
 const align=async()=>{{
  if(location.hash!==hash)return;
  let target;try{{target=document.getElementById(decodeURIComponent(hash.slice(1)))}}catch{{return}}
  if(!target)return;
  for(let n=target;n;n=n.parentElement)if(n.tagName==="DETAILS")n.open=true;
  await document.fonts?.ready;
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  if(location.hash===hash)target.scrollIntoView({{block:"start",behavior:"instant"}});
 }};
 if(document.documentElement.dataset.ebsLayoutReady==="1")align();
 else{{const observer=new MutationObserver(()=>{{if(document.documentElement.dataset.ebsLayoutReady==="1"){{observer.disconnect();align()}}}});
 observer.observe(document.documentElement,{{attributes:true,attributeFilter:["data-ebs-layout-ready"]}});window.addEventListener("load",align,{{once:true}});}}
}}
</script></body></html>\n'''
        if kind=='article':
            # Use the same quiet, closed disclosure styling as Ānāpānasati,
            # scoped to the research documentation of this generated reader.
            doc_style = '''<style id="uposatha-reader-documentation-style">
#explore-research .ana-inline-evidence{display:block;min-width:0;margin:.45rem 0 .85rem!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;clear:both}
#explore-research .ana-inline-evidence>summary{cursor:pointer;display:list-item;padding:.22rem 0;color:var(--ebs-ochre,var(--ebs-link,#886232));font:600 .92rem/1.5 var(--ebs-sans,system-ui,sans-serif);text-decoration:underline dotted;text-underline-offset:3px;white-space:normal}
#explore-research .ana-inline-evidence>summary:focus-visible{outline:2px solid var(--ebs-focus,#aa763e);outline-offset:3px}
#explore-research .ana-inline-evidence[open]>:not(summary){margin-top:.6rem;min-width:0}
</style>'''
            result = result.replace('</head>',doc_style+'</head>',1)
        head_end = result.index('</head>')
        main_end = result.rindex('</main>')
        return version_tags(result[:head_end])+result[head_end:main_end]+version_tags(result[main_end:])
    views={'article':shell('article','Uposatha','Observance, restraint and recollection in the early Buddhist texts',article_toc,article),
           'research':shell('research','Uposatha — Research','Detailed textual synthesis and research findings',rtoc,research),
           'sources':shell('sources','Uposatha — Source registers','Definitions, original formulations, occurrences and coverage',stoc,sources)}
    for kind, value in views.items():
        found=ids(value)
        assert len(found)==len(set(found)), ('duplicate ID',kind)
        for file, fragment in re.findall(r'href="(?:(article|research|sources)\.html)?#([^"]+)"',value):
            assert fragment in ids(views[file or kind]), (kind,file,fragment)
    uid=lambda s:set(re.findall(r'https://suttacentral\.net/([^/"#]+)',s))
    assert uid(views['article']) <= uid(archive), uid(views['article'])-uid(archive)
    return views

def main(check=False):
    path=OUT/'index.html'; archive=path.read_text()
    views=build(archive)
    if ENTRY not in archive:
        assert not check, 'Missing entry redirect'
        path.write_text(archive.replace('</head>',ENTRY+'</head>',1))
    for kind, value in views.items():
        path=OUT/(kind+'.html')
        if check: assert path.read_text()==value,'Stale '+str(path)
        else: path.write_text(value)
    print('Uposatha: complete archive IDs, derived links, source scope and deterministic views checked.')

if __name__=='__main__': main('--check' in sys.argv)
