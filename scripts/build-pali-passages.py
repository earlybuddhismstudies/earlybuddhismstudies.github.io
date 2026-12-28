"""Rebuild the study database's sourced passage table from EBS readers."""
from pathlib import Path
import html,json,re
root=Path(__file__).resolve().parents[1]
out=root/'pali/study'
out.mkdir(exist_ok=True)
records=[]
for path in sorted((root/'pali/pericopes').glob('*.html')):
    s=path.read_text()
    if 'const rows=' not in s: continue
    rows,lines=[json.JSONDecoder().raw_decode(s.split(x,1)[1])[0] for x in ('const rows=',',lines=')]
    assert rows and lines and all(len(r)>=4 for r in rows) and all(len(l)>=2 for l in lines),path
    title=html.unescape(re.search('<h1>(.*?)</h1>',s)[1])
    source=re.search('https://suttacentral.net/([^/"]+)/pli/ms',s)
    records.append(dict(id=path.stem,title=title,ref=source[1] if source else '',url='/pali/pericopes/'+path.name,rows=rows,lines=lines))
assert records
(out/'passages.json').write_text(json.dumps(records,ensure_ascii=False,separators=(',',':')))
print(len(records),sum(len(p['lines']) for p in records),sum(len(p['rows']) for p in records))
# Keep verse annotations tied to the exact occurrence, including repeated words.
text=(root/'dhammapada-study.html').read_text()
verses=[]
for chapter in re.finditer(r'<article class="chapter" id="(kap\d+)">(.*?)</article>',text,re.S):
    for pi,en in re.findall(r'<div class="verse">(.*?)</div></div><div class="translation">(.*?)</div></div>',chapter[2],re.S):
        def clean(t):
            return html.unescape(re.sub('<[^>]+>','',t)).strip()
        annotations=[]
        def token(m):
            d=m[0]
            surface=clean(re.search('<summary>(.*?)</summary>',d,re.S)[1])
            parts=re.search(r'<b>.*?</b><span>(.*?)</span>.*?Lemma / components:</strong>(.*?)<br/?>.*?Grammar:</strong>(.*?)</small>',d,re.S)
            annotations.append([surface,clean(parts[2]),clean(parts[1]),clean(parts[3])] if parts else [surface,'','',''])
            return surface
        line=clean(re.sub('<details.*?</details>',token,pi,flags=re.S).replace('<span class="pali-line">',' '))
        english=' '.join(map(clean,re.findall('<span class="english-line">(.*?)</span>',en,re.S)))
        assert line and english and annotations
        credit="ebs" if 'class="verse-language">EBS translation<' in en else "legacy"
        verses.append([chapter[1],line,english,annotations,credit])
assert len(verses)==423,len(verses)
(out/'verses.json').write_text(json.dumps(verses,ensure_ascii=False,separators=(',',':')))
print(len(verses),sum(len(v[3]) for v in verses),sum(not a[1] for v in verses for a in v[3]))
