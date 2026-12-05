"""Rebuild from DPD v0.4.20261124, frequency deck cards.json and tipitaka.critical 1.0.0 texts.rda.
Usage: python build.py DPD_DB CARDS_JSON TEXTS_RDA OUTPUT_DIR
Requires pyreadr. DPD-derived data CC BY-NC-SA 4.0."""
import sqlite3, re, json, sys, html, collections, pathlib, unicodedata
import pyreadr
db,cards,corpus,out=sys.argv[1:]
out=pathlib.Path(out);out.mkdir(parents=True,exist_ok=True)
def norm(x):return unicodedata.normalize('NFC',x.lower().replace('ṁ','ṃ'))
t=pyreadr.read_r(corpus)['texts']
observed={}
for _,row in t[t.collection.isin(['dn','mn','sn','an'])].iterrows():
 for word in row.text.split():
  word=norm(word)
  if re.fullmatch('[a-zāīūṅñṭḍṇḷṃ]+',word):observed.setdefault(word,row.id)
ranked=json.load(open(cards));rank={x[0]:i+1 for i,x in enumerate(ranked)}
groups={'pr':'verb','aor':'verb','fut':'verb','opt':'verb','imp':'verb','cond':'verb','imperf':'verb','perf':'verb','masc':'noun','fem':'noun','nt':'noun','adj':'adjective','pp':'adjective','prp':'adjective','ptp':'adjective','pron':'pronoun','card':'pronoun','ordin':'pronoun'}
limits={'verb':200,'noun':200,'adjective':80,'pronoun':20}
c=sqlite3.connect(db)
candidates=collections.defaultdict(list)
for lemma,pos,meaning,pattern,table,ebt in c.execute("select lemma_1,pos,meaning_1,pattern,inflections_html,ebt_count from dpd_headwords where meaning_1 != '' and inflections_html != ''"):
 h=norm(re.sub(r' \d[\d.]*$','',lemma))
 if h not in rank or pos not in groups:continue
 categories=groups[pos]
 # prioritize common attested senses and exact dictionary headword, preserve different grammatical paradigms
 candidates[h].append((pos,meaning,pattern,table,ebt,lemma))
allowed={}; preferred={}; glosses={}
for row in ranked:
 tags=set(re.split(r'\s*/\s*',' / '.join(p.replace('.','') for p,g in row[2])))
 allowed[row[0]]=set(groups[t] for t in tags if t in groups)
 preferred[row[0]]=[t.strip() for p,g in row[2] for t in p.replace('.','').split('/') if t.strip() in groups]
 glosses[row[0]]=row[2]
 if 'verb' in tags:allowed[row[0]].add('verb')
 if 'numeral' in tags:allowed[row[0]].add('pronoun')
counts=collections.Counter(); result=[]; labels=collections.Counter()
for h,r in sorted(rank.items(),key=lambda x:x[1]):
 seen=set()
 for pos,meaning,pattern,table,ebt,lemma in sorted(candidates[h],key=lambda x:(preferred[h].index(x[0]) if x[0] in preferred[h] else 99,-x[4],x[-1])):
  group=groups[pos]
  if group not in allowed[h] or group in seen or counts[group]>=limits[group]:continue
  cells=[]
  for title,body in re.findall(r"<td title='([^']*)'>(.*?)</td>",table,re.S):
   if not re.fullmatch(r'(?:(?:masc|fem|nt|1st|2nd|3rd|reflx) )?(?:nom|acc|instr|dat|abl|gen|loc|voc|pr [123](?:st|nd|rd)|imp [123](?:st|nd|rd)|opt [123](?:st|nd|rd)|fut [123](?:st|nd|rd)|aor [123](?:st|nd|rd)|cond [123](?:st|nd|rd)|imperf [123](?:st|nd|rd)|perf [123](?:st|nd|rd)) (?:sg|pl)',title):continue
   forms=[]
   for x in re.split(r'<br\s*/?>',body):
    x=norm(html.unescape(re.sub('<[^>]+>','',x)).strip())
    if re.fullmatch('[a-zāīūṅñṭḍṇḷṃ]+',x) and x not in forms:forms.append(x)
   if forms:
    cells.append([title,forms]);labels[title]+=1
  evidence={f:observed[f] for _,fs in cells for f in fs if f in observed}
  if len(evidence)<2 or sum(any(f in evidence for f in fs) for _,fs in cells)<3:continue
  seen.add(group);counts[group]+=1
  # Use the existing learning deck's matching grammatical gloss(es), not unrelated homonyms.
  relevant=[g for p,g in glosses[h] if pos in [t.strip() for t in p.replace('.','').split('/')] or p=='verb' and group=='verb' or p=='numeral' and group=='pronoun']
  if relevant:meaning='; '.join(dict.fromkeys(relevant))[:500]
  result.append([h,group,pos,meaning,pattern,r,cells,evidence,lemma])
 if counts==limits:break
result.sort(key=lambda x:(x[5],x[1]))
for i in range(0,len(result),30):
 (out/f'words-{i//30+1:02}.json').write_text(json.dumps(result[i:i+30],ensure_ascii=False,separators=(',',':')),encoding='utf-8')
meta={'count':len(result),'chunks':(len(result)+29)//30,'categories':dict(counts),'cells':sum(len(x[6]) for x in result),'observedCells':sum(sum(any(f in x[7] for f in fs) for _,fs in x[6]) for x in result),'source':'DPD v0.4.20261124 / tipitaka.critical 1.0.0'}
(out.parent/'meta.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
print(meta);print('labels',labels);print('examples',[(x[0],x[1],x[5]) for x in result[:30]])
for x in result:
 if x[0] in ('viharati','vihāra'):print(x[0],x[6][:8],x[7])
