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
