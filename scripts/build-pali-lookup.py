#!/usr/bin/env python3
"""Index exact spellings into EBS's existing vocabulary/inflection JSON chunks.

The source datasets are derived from Digital Pāḷi Dictionary (CC BY-NC-SA 4.0).
The index contains pointers rather than a second copy of lexical definitions.
"""
import json, unicodedata, re
from pathlib import Path
from collections import defaultdict
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/pali-lookup-data'
OUT.mkdir(exist_ok=True)
def norm(s): return unicodedata.normalize('NFC',s.lower().replace('ṁ','ṃ'))
def valid(s):return re.fullmatch(r'[a-zāīūṅñṭḍṇḷṃ]+',s)
forms=defaultdict(set)
for f in sorted((ROOT/'pali/vocabulary/data').glob('cards-*.json')):
    chunk=int(f.stem.split('-')[-1])
    for lemma,_,senses,examples,ref,example,source in json.loads(f.read_text()):
        for form in set([lemma,example,*examples]):
            k=norm(form)
            if valid(k):forms[k].add(chunk)
for f in sorted((ROOT/'pali/inflections/data').glob('words-*.json')):
    chunk=-int(f.stem.split('-')[-1])
    for lemma,kind,gender,meaning,_,rank,cells,attestations,headword in json.loads(f.read_text()):
        for grammar,spellings in cells:
            for form in spellings:
                k=norm(form)
                if valid(k):forms[k].add(chunk)
# Do not automatically mark English homographs such as "so", "me" or "no".
# Even if listed as a Pāli word, they require an explicitly marked Pāli context.
terms='anatta anicca dukkha sukha kamma kammanta dhamma dhammacakkhu sati bhava jhana jati kusala akusala nirodha magga citta phassa vedana upadhi lobha dosa moha chanda cetana samatha vipassana samadhi metta mudita upekkha nekkhamma anussati anupubbikatha paritta rakkha sotapatti sotapanna appamada ariya ariyasavaka bhikkhu bhikkhuni arahant arahat nibbana tanha pabbajita gahattha sangha sutta nikaya anusaya indriya bojjhanga satipatthana avijja manasikara sankhara patisandhi patipada vitakka vicara nimitta ayatana vipaka paticcasamuppada brahmavihara brahmacariya dhammanupassana pabbajja upadana kilesa'.split()
concepts={}
for c in json.loads((ROOT/'study/manifest.json').read_text())['concepts']:
    for part in re.split(r'[–—/ ]+',c['name']):
        k=norm(part)
        if valid(k):concepts[k]='/study/'+c['key']+'/index.html';terms.append(k)
for href,title in re.findall(r'<a[^>]*href="(/study/[a-z-]+/index.html)"[^>]*>.*?<[^>]*class="study-card-title"[^>]*>([^<]+)',(ROOT/'concepts.html').read_text(),re.S):
    k=norm(title.strip())
    if valid(k):concepts[k]=href;terms.append(k)
for term in ('cāga','dāna','cāgānussati'):
    concepts[term]='/study/caga/index.html';terms.append(term)
for p in OUT.glob('*.json'):p.unlink()
(OUT/'index.json').write_text(json.dumps({'forms':{k:sorted(v) for k,v in sorted(forms.items())},'terms':sorted(set(terms)),'concepts':concepts},ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
(OUT/'DATA-LICENSE.txt').write_text('Derived form index from the existing EBS vocabulary and inflection data, licensed CC BY-NC-SA 4.0. See /pali/vocabulary/DATA-LICENSE.txt and /pali/inflections/DATA-LICENSE.txt. Original lexical and paradigmatic data: Digital Pāḷi Dictionary, Bodhirasa Bhikkhu and contributors, v0.4.20261124 (https://github.com/digitalpalidictionary/dpd-db). Changes: index exact spellings into existing EBS data chunks; add selected editorial terms. The derived index is distributed under CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/).\n',encoding='utf-8')
print(len(forms),'forms indexed in existing datasets')
