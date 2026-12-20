"""Index candidate sites for Sukha. Run with the pinned sc-data directory and relationship index."""
import re, json, pathlib, sys, html, unicodedata, base64, zlib
def emit(rows):
    for i in range(0,len(rows),50):
        print('SKDATA',base64.b64encode(zlib.compress(json.dumps(rows[i:i+50],ensure_ascii=False).encode())).decode())
root=pathlib.Path(sys.argv[1])
rels=json.load(open(sys.argv[2]))['index']
rows=[]
for lang,pattern in [('lzh',r'樂|安隱|安穩|快哉|安快'),('san',r'sukh|suk[hḫ]a'),('pgd',r'suh[aāeioīu]|sukh'),('xct',r'བདེ|bde')]:
    for f in sorted((root/'html_text'/lang/'sutta').rglob('*.html')):
        hits=[]
        for i,s in enumerate(f.read_text().splitlines(),1):
            t=unicodedata.normalize('NFC',html.unescape(re.sub('<[^>]*>','',s)))
            n=len(re.findall(pattern,t,re.I))
            if n:hits.append([i,n])
        rows.append(['file',str(f.relative_to(root)),hits])
for uid,edges in rels.items():
    if re.match(r'^(?:an|sn|dn|mn|dhp|snp|thag|thig|iti|ud|kp)\d',uid) and 'sutta' not in uid:
        found=[e for e in edges if e[1] in ('full','partial','resembling') and not re.match('^(?:an|sn|dn|mn|dhp|snp|thag|thig|iti|ud|kp)[0-9]',e[2])]
        if found:rows.append(['rel',uid,found])
emit(rows)
print('COUNT',len(rows))
