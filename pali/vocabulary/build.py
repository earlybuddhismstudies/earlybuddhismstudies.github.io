import pyreadr,collections,re,json,unicodedata,os
from collections import Counter,defaultdict
os.chdir(os.environ.get('PALI_VOCAB_DATA', '/tmp/palivocab'))
t=pyreadr.read_r('tipitaka.critical/data/texts.rda')['texts']
t=t[t.collection.isin(['dn','mn','sn','an'])]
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
# DPD txt each entry first line: headword [sense], pos. definition + verification flag
dictionary=defaultdict(list)
for block in open('dpd.txt',encoding='utf-8').read().split('\n\n'):
 first=block.split('\n',1)[0]
 m=re.match(r'^(.+?)(?:\s+\d+(?:\.\d+)*)?, ([^.]+)\. (.+?)\s*([✔✘◑])?$',first)
 if not m: continue
 head,pos,gloss,check=m.groups()
 head=norm(head);pos=pos.strip();gloss=gloss.strip()
 # focus on lexical meanings, not purely grammatical notation
 if pos in {'letter','prefix','suffix','ve','cs','root','gram'} or gloss.startswith('(gram)'): continue
 # strip literal etymology for brevity only, otherwise retain DPD's words
 gloss=gloss.split('; lit.')[0].split('; literally')[0].strip()
 if not gloss or len(gloss)>1000:continue
 dictionary[head].append((pos,gloss,check or ''))
print('dictionary',len(dictionary))
counts=Counter();forms=defaultdict(Counter);example={}; per=defaultdict(Counter); skipped=Counter(); n_rows=0
for _,r in t.iterrows():
 a=r.text.split(); b=r.text_lemmatized.split()
 assert len(a)==len(b)
 n_rows+=1
 for index,(surface,lemma) in enumerate(zip(a,b)):
  surface,lemma=norm(surface),norm(lemma)
  if not re.fullmatch(r'[a-zāīūṅñṭḍṇḷṃ]+',surface) or surface in ('pe','peyyālaṃ','peyyālo') or (index<2 and surface in ('dīgha','majjhima','saṃyutta','aṅguttara','nikāya')):
   skipped[surface]+=1;continue
  if lemma=='ti' and surface in numti: lemma='ti (three)'
  else: lemma=correction.get((lemma,surface),merge.get(lemma,lemma))
  counts[lemma]+=1; forms[lemma][surface]+=1;per[r.collection][lemma]+=1
  if lemma not in example:example[lemma]=(r.id,surface)
# manually reviewed headwords with ambiguous spelling or unreliable machine labels; editorial glosses
overrides={
'ta':('pron.','that; he, she, it; they'),
'ti':('particle','marks the end of quoted speech or thought (iti)'),
'ti (three)':('numeral','three'),
'ahaṃ':('pron.','I; me; we (first-person forms)'),
'ima':('pron.','this; these (including ayaṃ and idaṃ)'),
'ya':('pron.','who; which; whatever (relative pronoun)'),
'ka':('pron.','who? what? which?'),
'tumha':('pron.','you (second-person pronoun)'),
'bhikkhu':('masc.','monk; mendicant; bhikkhave = monks! (vocative plural)'),
'bhagavant':('masc.','the Blessed One; an epithet of the Buddha'),
'bhante':('voc.','venerable sir; respectful form of address'),
'āyasmant':('masc.','venerable; reverend (honorific)'),
'bhavant':('pron. / masc.','sir; respected person; polite form of address'),
'vā':('particle','or; either'),
'va':('particle','like; as; just; emphatic particle'),
'ca':('particle','and; also'),
'ce':('particle','if'),
'paṭipadā':('fem.','practice; way; course of conduct'),
'vācā':('fem.','speech; utterance'),
'saññā':('fem.','perception; recognition'),
'paññā':('fem.','wisdom; understanding; discernment'),
'ṭhāna':('nt.','place; position; state; occasion; possibility'),
'nibbāna':('nt.','extinguishment; quenching; liberation (context determines sense)'),
'samādhi':('masc.','mental collectedness; concentration; stability of mind'),
'jhāna':('nt.','meditative absorption; jhāna'),
'dukkha':('adj. / nt.','painful; suffering; distress; unsatisfactoriness'),
'dhamma':('masc.','teaching; quality; phenomenon; principle; mental object'),
'kamma':('nt.','action; intentional action; deed'),
'abhiññā':('fem.','direct knowledge; higher knowledge'),
'saddhā':('fem.','confidence; faith'),
'satthar':('masc.','teacher; master'),
'catu':('numeral','four'),
'dvi':('numeral','two'),
'kathaṃ':('adv.','how? in what way?'),
'ajjhattaṃ':('adv.','internally; inwardly'),
'sammā':('adv.','rightly; correctly; properly'),
'bhava':('masc.','becoming; existence; state of existence'),
'atta':('masc.','self; oneself'),
'ariya':('adj. / masc.','noble; a noble person'),
'kusala':('adj. / nt.','skillful; wholesome; good'),
'akusala':('adj. / nt.','unskillful; unwholesome'),
'viharati':('verb','dwells; lives; abides'),
'hoti':('verb','is; becomes; exists'),
'bhavati':('verb','becomes; is; comes to be'),
'āya':('masc.','income; coming in; entrance'),
'saṅkhāra':('masc.','formation; formative activity; conditioned thing (context dependent)'),
}
# DPD may still have alternative spelling e.g. root normalization aliases
aliases={'āyasmant':'āyasmā','raja':'rāja','araha':'arahant','cetas':'cetas','manas':'manas','samaṇabrāhmaṇa':'samaṇabrāhmaṇā'}
def defs(lemma):
 # MN 141: jhānaṁ upasampajja viharati — an attested non-ordination sense.
 if lemma=='upasampajjati':
  return [['pr','enters; attains (a state)'],['pr','becomes fully ordained; takes higher ordination (monastic context)']],'editorial'
 if lemma in overrides:return [overrides[lemma]],'editorial'
 candidates=dictionary.get(lemma) or dictionary.get(aliases.get(lemma,''),[])
 if not candidates: return [],''
 # First prioritize verified meanings, retain sense order; deduplicate definitions.
 good=[x for x in candidates if x[2]=='✔'] or candidates
 out=[]; seen=set()
 for pos,g,flag in good:
  # compact, but do not cut a gloss in the middle
  g='; '.join(g.split('; ')[:4])
  if g not in seen:
   seen.add(g);out.append([pos,g])
  if len(out)>=3:break
 return out,'DPD'
# We do not invent the meanings of unmatched lemmata. Exclude, report their coverage separately.
# Stable frequency ordering, deterministic ties (unicode).
ranked=sorted(counts.items(),key=lambda kv:(-kv[1],kv[0]))
out=[];missing=[]
for lem,n in ranked:
 definitions,source=defs(lem)
 if not definitions:
  missing.append((lem,n,forms[lem].most_common(3)));continue
 # most common inflections (show actual observed forms, not guesses).
 f=[x for x,c in forms[lem].most_common(4)]
 out.append([lem,n,definitions,f,example[lem][0],example[lem][1],source])
print('tokens',counts.total(),'skipped',skipped.total(),'words',len(counts),'matched',len(out),'missing',len(missing))
print('top 25:',[(x[0],x[1],x[2]) for x in out[:25]])
print('missing high:',missing[:50])
for k in [100,500,1000,2000,3000,4000,5000,6000,8000,10000]:
 print(k,sum(x[1] for x in out[:k]),round(100*sum(x[1] for x in out[:k])/counts.total(),3))
json.dump(out[:6000],open('cards.json','w'),ensure_ascii=False,separators=(',',':'))
meta={'corpus':'DN, MN, SN, AN from tipitaka.critical 1.0.0','texts':n_rows,'tokens':counts.total(),'types':len(counts),'skipped':skipped.total(),'dictionaryMatched':len(out),'missingTypes':len(missing),'missingTokens':sum(x[1] for x in missing),'coverage':{str(k):round(100*sum(x[1] for x in out[:k])/counts.total(),2) for k in [100,500,1000,2000,3000,4000,5000,6000,8000,10000]},'dictionary':'DPD v0.4.20261124','count':6000}
json.dump(meta,open('meta.json','w'),ensure_ascii=False,indent=2)
os.makedirs('chunks',exist_ok=True)
for i in range(0,6000,250):
 json.dump(out[i:i+250],open(f'chunks/cards-{i//250+1:02}.json','w'),ensure_ascii=False,separators=(',',':'))

