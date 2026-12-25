"""Locate review candidates only in the exact requested Pāli discourse."""
from collections import defaultdict, Counter
import json
import re
import unicodedata

# Deliberately narrow search cues, not definitions or assertions about speakers.
CUES = {
    'thematic/rejected-views': ('micchādiṭṭh','diṭṭhigat','diṭṭhijāl','sassato loko',
        'asassato loko','antavā loko','anantavā loko','natthi dinnaṁ','natthi kammaṁ',
        'natthi hetu','natthi paccayo','mā hevaṁ','pāpikā diṭṭhi','pāpakaṁ diṭṭhigataṁ',
        'diṭṭhiniss','diṭṭhivisū','diṭṭhisaṁyojan','ucchedavād','sassatavād'),
    'thematic/lay-teachings': ('gahapat','gahapaṭ','upāsak','upāsik','gahaṭṭh','gihī','gihissa','gihīnaṁ'),
    'thematic/women-in-early-buddhism': ('bhikkhunī','bhikkhuniy','bhikkhuniṁ','bhikkhuniyo',
        'upāsik','itthī','itthiy','itthiṁ','mātugām','mahāpajāpat'),
    'thematic/from-the-gross-to-the-subtle': ('upādānakkhandh','oḷārika','oḷārikā','sukhuma','sukhumā'),
    'thematic/ethical-purification-to-jhana': ('avippaṭisār','pāmojj','pītiṁ','jhānaṁ','jhānā'),
    'thematic/hearing-dhamma-stream-entry': ('dhammassavan','sotāpatt','sotāpann','dhammacakkhu'),
}


def tokens(text):
    return re.findall(r'[^\W\d_]+',unicodedata.normalize('NFC',text.lower()).replace('ṃ','ṁ'))


def phrases(words):
    for i in range(len(words)-4):
        gram = tuple(words[i:i+5])
        if len(set(gram))>=4 and sum(map(len,gram))>=24:
            yield gram


def spans(base,witness,relations,positions):
    for left,kind,right in relations:
        if kind!='full':
            continue
        for address,other in ((left,right),(right,left)):
            if other.partition('#')[0]!=witness:
                continue
            match = re.fullmatch(re.escape(base)+r'#(\d+(?:\.\d+)+)(?:-#?(\d+(?:\.\d+)+))?',address)
            if not match:
                continue
            start = base+':'+match[1]
            end = base+':'+(match[2] or match[1])
            if start in positions and end in positions and positions[start]<=positions[end]:
                yield start,end,address,other


class Locator:
    def __init__(self,db,originals):
        self.originals = originals
        self.docs = defaultdict(list)
        self.forms = defaultdict(dict)
        self.seeds = defaultdict(list)
        self.cache = {}
        self.frequency = None
        for ref,text in originals.items():
            if text.strip() and '…' != text.strip():
                self.docs[ref.partition(':')[0]].append(ref)
        for study,ref,role,linked,raw in db.execute(
                'SELECT study,ref,role,linked,forms FROM uses ORDER BY study,ref'):
            if role in ('primary','secondary'):
                for form in json.loads(raw):
                    words = tokens(form)
                    if len(words)==1 and len(words[0])>=5:
                        self.forms[study].setdefault(words[0],ref)
            if linked or role=='base':
                self.seeds[study].append(ref)

    def repeated(self,study):
        if study not in self.cache:
            found = {}
            for ref in self.seeds[study]:
                for gram in phrases(tokens(self.originals.get(ref,''))):
                    found.setdefault(gram,ref)
            self.cache[study] = found
        return self.cache[study]

    def count_grams(self):
        # Only count phrases that could actually route a study task.
        wanted = set()
        for study in self.seeds:
            wanted.update(self.repeated(study))
        freq = Counter()
        for refs in self.docs.values():
            present = set()
            for ref in refs:
                present.update(g for g in phrases(tokens(self.originals[ref])) if g in wanted)
            freq.update(present)
        self.frequency = freq

    def search(self,study,a,b,relations):
        refs = self.docs.get(a,[])
        if not refs:
            return dict(status='base-unavailable',candidates=[])
        positions = {ref:i for i,ref in enumerate(refs)}
        options = {}
        def offer(ref,priority,method,**why):
            key = (priority,positions[ref])
            if ref not in options or key<options[ref][0]:
                options[ref] = key,dict(ref=ref,method=method,**why)
        for start,end,address,other in spans(a,b,relations,positions):
            offer(start,0,'relation-anchor' if start==end else 'relation-range-start',
                  address=address,witness=other,end=end)
        known = self.repeated(study)
        forms = self.forms[study]
        cues = CUES.get(study,())
        for ref in refs:
            words = tokens(self.originals[ref])
            if known:
                for gram in phrases(words):
                    previous = known.get(gram)
                    if previous and previous.partition(':')[0]!=a:
                        if self.frequency is None:
                            self.count_grams()
                        if 2<=self.frequency[gram]<=8:
                            offer(ref,1,'repeated-phrase',phrase=' '.join(gram),source_ref=previous,
                                  discourse_count=self.frequency[gram])
            for word in words:
                if word in forms:
                    offer(ref,2,'registered-form',word=word,source_ref=forms[word])
                for form,origin in forms.items():
                    if len(form)>=6 and word.startswith(form) and len(word)>=len(form)+3:
                        offer(ref,4,'possible-compound',word=word,prefix=form,source_ref=origin)
            for cue in cues:
                if ' ' in cue:
                    if ' '+cue+' ' in ' '+' '.join(words)+' ':
                        offer(ref,2,'theme-phrase',phrase=cue)
                else:
                    for word in words:
                        if word.startswith(cue) and not word.startswith(('gahapatiputt','gahapaṭiputt')):
                            offer(ref,3,'theme-prefix',prefix=cue,word=word)
                            break
        chosen = []
        seen = set()
        for _,item in sorted(options.values(),key=lambda x:x[0]):
            text = self.originals[item['ref']].strip()
            if text not in seen:
                chosen.append(item)
                seen.add(text)
            if len(chosen)==2:
                break
        return dict(status='review' if chosen else 'no-match',candidate_segments=len(options),
                    candidates=chosen)


def enrich(packet,row,locator,pair):
    if row['category']!='parallel' or any('pali' in p for p in packet['passages']):
        return
    a,b = row['detail']['base'],row['detail']['witness']
    result = locator.search(row['study'],a,b,pair(a,b)['relations'])
    packet['search'] = result
    for hit in result['candidates']:
        uid,seg = hit['ref'].split(':',1)
        if uid!=a:
            raise ValueError('Candidate outside requested discourse')
        text = locator.originals[hit['ref']]
        hit['url'] = 'https://suttacentral.net/'+a+'/pli/ms#'+seg
        hit['pali'] = text
    if result['candidates']:
        packet['gap'] = 'Unverified search leads only. Read the full discourse, check the speaker and compare the witness independently.'
    else:
        packet['gap'] = 'No candidate selected. Locate both passages manually. This does not establish absence.'
