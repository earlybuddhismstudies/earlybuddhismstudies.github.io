"""Compute MN lexical coverage using the existing EBS card ranks and corpus normalization."""
import json,re,unicodedata,collections,sys
from pathlib import Path
import pyreadr
from collections import Counter
def norm(x): return unicodedata.normalize('NFC',x.lower().replace('ṁ','ṃ'))
# Corpus corrections are deliberately conservative: use the observed form to disambiguate demonstrable errors.
correction={
('va','vā'):'vā',('va','ve'):'ve',('ca','ce'):'ce',('ca','cā'):'ca',('ta','naṃ'):'ta',
('ti','ti'):'ti',('pa','passa'):'passati',('pa','pānaṃ'):'pāna',('pa','pehī'):'pehi',
('nika','nikāya'):'nikāya',('āya','āyasmā'):'āyasmant',('bhanta','bhante'):'bhante',
('aya','ayaṃ'):'ima',('aya','ayan'):'ima',('aha','ahaṃ'):'ahaṃ',('aha','ahan'):'ahaṃ',
('hi','hīnaṃ'):'hīna',('ma','mā'):'mā',('ma','māse'):'māsa',('ma','mānaṃ'):'māna',
('samma','sammā'):'sammā',('tatha','tathā'):'tathā',('katha','kathaṃ'):'kathaṃ',
('da','dānaṃ'):'dāna',('da','dāni'):'dāni',('da','dehi'):'dadāti',('sattha','satthā'):'satthar',
('saddha','saddhāya'):'saddhā',('saddha','saddhā'):'saddhā',
('na','nānaṃ'):'nānā',('na','nānan'):'nānā',
}
merge={'bhikkhave':'bhikkhu','bhikkhi':'bhikkhu','bhagavato':'bhagavant','bhagavatā':'bhagavant','idaṃ':'ima','rañño':'rāja','paṭipada':'paṭipadā','vāca':'vācā','abhiñña':'abhiññā','pañña':'paññā','sañña':'saññā','ṭha':'ṭhāna','aja':'aja','ajjhatta':'ajjhattaṃ','nisīdi':'nisīdati','ahosi':'hoti','viharanta':'viharati','upasaṅkamitvā':'upasaṅkamati','upasampajja':'upasampajjati','abhivādetvā':'abhivādeti','bhanta':'bhante'}
# Common unsegmented surface forms: retain the observed token, credit its main lexical headword.
# This is not full sandhi splitting; each token is counted exactly once.
merge.update({'assādañca':'assāda','nissaraṇañca':'nissaraṇa','ādīnavañca':'ādīnava',
 'atthaṅgamañca':'atthaṅgama','samudayañca':'samudaya','dhammañca':'dhamma',
 'katamañca':'katama','cittanti':'citta','maraṇāti':'maraṇa','lokoti':'loka',
 'sukhañca':'sukha','ṭhānañca':'ṭhāna','bhagavāti':'bhagavant','bahuñca':'bahu',
 'bhikkhusaṅghañca':'bhikkhusaṅgha','attanāva':'atta','dvepi':'dvi','bhagavantaṃyeva':'bhagavant',
 'dosañca':'dosa','ahosī':'hoti','bhāsissāmī':'bhāsati','assasissāmī':'assasati','passasissāmī':'passasati'})
numti={'tīhi','tisso','tīṇi','tiṇṇaṃ','tissannaṃ','tīsu','tiṇṇannaṃ','tībhi'}

base=Path(__file__).resolve().parent
cards=[card for p in sorted((base/'data').glob('cards-*.json')) for card in json.loads(p.read_text())]
assert len(cards)==6000 and len({c[0] for c in cards})==6000
rank={c[0]:i+1 for i,c in enumerate(cards)}
t=pyreadr.read_r(sys.argv[1])['texts']
groups=collections.defaultdict(Counter)
for _,r in t[t.collection=='mn'].iterrows():
 m=re.match(r'^mn\s*0*(\d+)(?!\d)',str(r.id),re.I)
 if not m: raise ValueError(f'Unrecognized MN id: {r.id}')
 n=int(m.group(1))
 a=r.text.split(); b=r.text_lemmatized.split()
 assert len(a)==len(b)
 for index,(surface,lemma) in enumerate(zip(a,b)):
  surface,lemma=norm(surface),norm(lemma)
  if not re.fullmatch(r'[a-zāīūṅñṭḍṇḷṃ]+',surface) or surface in ('pe','peyyālaṃ','peyyālo') or (index<2 and surface in ('dīgha','majjhima','saṃyutta','aṅguttara','nikāya')): continue
  lemma='ti (three)' if lemma=='ti' and surface in numti else correction.get((lemma,surface),merge.get(lemma,lemma))
  groups[n][lemma]+=1
assert set(groups)==set(range(1,153)), sorted(groups)
out=[]
for n,c in sorted(groups.items()):
 total=sum(c.values()); histogram=Counter()
 for lemma,count in c.items():
  if lemma in rank: histogram[rank[lemma]]+=count
 thresholds={}
 for goal in (90,95):
  running=0; thresholds[str(goal)]=None
  for k,v in sorted(histogram.items()):
   running+=v
   if running*100>=goal*total: thresholds[str(goal)]=k;break
 out.append(dict(id=f'mn{n}',tokens=total,coverage={str(k):round(100*sum(v for r,v in histogram.items() if r<=k)/total,2) for k in (500,1000,2000,3000,4000,5000,6000)},thresholds=thresholds,ranks=sorted(histogram.items()),unmatched=total-sum(histogram.values())))
(base/'mn-coverage.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
