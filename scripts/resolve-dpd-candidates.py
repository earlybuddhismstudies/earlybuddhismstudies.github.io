"""Resolve exact DPD lookup keys to dictionary headword IDs; audit only.
Usage: python scripts/resolve-dpd-candidates.py DPD.db dpd-matched-candidates.json
"""
import sqlite3,pathlib,sys,json,collections
db=sqlite3.connect(pathlib.Path(sys.argv[1]).resolve().as_uri()+'?mode=ro',uri=True)
rows=json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'))
heads={r[0]:r[1:] for r in db.execute('SELECT id,lemma_1,pos,grammar,meaning_1,meaning_2 FROM dpd_headwords')}
lookup=dict(db.execute('SELECT lookup_key,headwords FROM lookup'))
stats=collections.Counter(); result=[]
for r in rows:
 ids=set(); invalid=False
 for k in r['dpd_keys']:
  try:
   values=json.loads(lookup[k])
   if not isinstance(values,list):raise ValueError('not list')
   ids.update(int(v) for v in values)
  except (ValueError,TypeError,KeyError):invalid=True
 entries=[dict(id=i,lemma=heads[i][0],pos=heads[i][1],grammar=heads[i][2],meaning_1=heads[i][3],meaning_2=heads[i][4]) for i in sorted(ids) if i in heads and (heads[i][3] or heads[i][4])]
 category='unresolved' if invalid or not entries or any(i not in heads for i in ids) else 'single_headword' if len(entries)==1 else 'multiple_headwords'
 stats[category+'_forms']+=1;stats[category+'_tokens']+=int(r['occurrences'])
 result.append(dict(surface_form=r['surface_form'],category=category,entries=entries))
pathlib.Path('dpd-resolved-candidates.json').write_text(json.dumps(dict(source='DPD v0.4.20261124, Bodhirasa Bhikkhu and contributors',license='CC BY-NC-SA 4.0',source_url='https://github.com/digitalpalidictionary/dpd-db',records=result),ensure_ascii=False),encoding='utf-8')
print(json.dumps(dict(stats)))
