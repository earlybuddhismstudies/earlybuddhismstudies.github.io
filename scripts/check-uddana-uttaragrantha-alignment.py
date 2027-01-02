#!/usr/bin/env python3
"""Replay a bounded alignment of the overlapping Upāli-question mnemonic headings."""
import argparse, hashlib, json, re
from collections import Counter
from difflib import SequenceMatcher
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
INVENTORY=ROOT/'_collections/uddana-derge-variants-20270102.json'
RECORD=ROOT/'_collections/uddana-uttaragrantha-alignment-20270102.json'
SOURCE_PIN='ac7a080e3910255247c6846a684bcab21698449e'
LABEL={'sdom la':'སྡོམ་ལ།','mdor na':'མདོར་ན།'}
# A structural alignment hypothesis, not a fully collated list of parallel passages.
PAIRS=[(i,i) for i in range(1,31)]+[(i,i+1) for i in range(31,39)]+[(i,i) for i in range(40,97)]
def sha(s): return hashlib.sha256(s.encode()).hexdigest()
def tokens(s): return [x for x in re.split(r'[་༌།\s]+',s) if x]
def similarity(a,b): return round(SequenceMatcher(None,tokens(a),tokens(b),autojunk=False).ratio(),4)
def align(source_dir, inv, prior):
    raw=(source_dir/'012-tagged.txt').read_bytes()
    assert hashlib.sha256(raw).hexdigest()==next(v['sha256'] for v in prior['volumes'] if v['volume']==12)
    lines=raw.decode('utf-8-sig').splitlines()
    cleaned=[re.sub(r'\[[^\]]+\]','',l) for l in lines]
    text=''.join(cleaned); starts=[0]
    for line in cleaned:starts.append(starts[-1]+len(line))
    def witnesses(tag):
        out=[]
        for r in inv['rows']:
            if r['v']!=12 or r['text']!=tag or r['disposition']!='pre-ending-list-candidate':continue
            if r['label'] not in LABEL:continue
            pos=starts[r['l']-1]+r['o'];label=LABEL[r['label']]
            assert text[pos:pos+len(label)]==label
            tail=re.sub(r'\{[^}]+\}', '',text[pos+len(label):pos+len(label)+1300])
            clauses=[re.sub(r'\s+','',c) for c in tail.split('།') if c.strip()]
            assert sha('།'.join(clauses[:4]))==r['opening_four_clause_sha256']
            # Find a conventional question incipit in a bounded window, without forcing a boundary.
            boundary=next((i for i,c in enumerate(clauses[:14]) if i>0 and (c.startswith('བཙུན་པ་') or c.startswith('སངས་རྒྱས་བཅོམ་ལྡན་འདས་ལ་'))),None)
            out.append(dict(ordinal=len(out)+1,id=r['id'],folio=r['f'],line=r['l'],label=r['label'],opening_four='།'.join(clauses[:4]),opening_first=clauses[0],candidate_verse_clause_count=boundary,candidate_verse='།'.join(clauses[:boundary]) if boundary else None,question_incipit='།'.join(clauses[boundary:boundary+2])[:240] if boundary else None))
        return out
    short=witnesses('T7');long=witnesses('T7a')
    assert len(short)==96 and len(long)>=97
    counts_s=Counter(r['opening_first'] for r in short)
    counts_l=Counter(r['opening_first'] for r in long[:96])
    results=[]
    for a,b in PAIRS:
        s,l=short[a-1],long[b-1]
        sim=similarity(s['opening_four'],l['opening_four'])
        v=similarity(s['candidate_verse'],l['candidate_verse']) if s['candidate_verse'] and l['candidate_verse'] else None
        results.append(dict(short_ordinal=a,long_ordinal=b,short=s,long=l,opening_four_token_similarity=sim,candidate_verse_token_similarity=v,initial_clause_repeated_in_short=counts_s[s['opening_first']]>1,initial_clause_repeated_in_long_overlap=counts_l[l['opening_first']]>1,status='structural-candidate'))
    return {'pairs':results,'unpaired_short':short[38],'unpaired_long':long[30],'next_long':long[96], 'counts':{'proposed_pairs':len(results),'unpaired_per_version':1,'opening_four_exact': Track(results,lambda x:x['opening_four_token_similarity']==1),'opening_four_similarity_ge_0_6':Track(results,lambda x:x['opening_four_token_similarity']>=0.6),'opening_four_similarity_lt_0_4':Track(results,lambda x:x['opening_four_token_similarity']<0.4),'paired_candidate_boundaries':Track(results,lambda x:x['candidate_verse_token_similarity'] is not None),'repeated_initial_clause_either_witness':Track(results,lambda x:x['initial_clause_repeated_in_short'] or x['initial_clause_repeated_in_long_overlap'])}}
def Track(rows,test):return sum(map(test,rows))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--source-dir',required=True,type=Path);p.add_argument('--record',default=RECORD,type=Path);p.add_argument('--emit',action='store_true');a=p.parse_args()
    prior=json.loads((ROOT/'_collections/uddana-derge-vinaya-review-20270101.json').read_text())
    actual=align(a.source_dir,json.loads(INVENTORY.read_text()),prior)
    if a.emit:print(json.dumps(actual,ensure_ascii=False))
    else:
        expected=json.loads(a.record.read_text());assert expected['alignment']==actual
        print('Replayed 95 proposed structural pairs, two unmatched headings, and next heading against the pinned source.')
