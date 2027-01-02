#!/usr/bin/env python3
"""Replay the bounded Derge Uttaragrantha group/explicit question-marker audit."""
import argparse, bisect, collections, hashlib, json, re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
C=ROOT/'_collections'
RECORD=C/'uddana-uttaragrantha-prose-20270102.json'
PIN='ac7a080e3910255247c6846a684bcab21698449e'
LABEL={'sdom la':'སྡོམ་ལ།','mdor na':'མདོར་ན།'}
# A broad screen permits the four unpunctuated question/answer joins and the one
# rhetorical occurrence. It is not a segmentation of all questions.
Q=re.compile(r'ཅིར་འགྱུར[^།]{0,20}།')
FORMS={'ཅིར་འགྱུར་ལགས།':'honorific','ཅིར་འགྱུར།':'bare','ཅིར་འགྱུར་ཞེ་ན།':'rhetorical','ཅིར་འགྱུར་ཉེས་བྱས་སོ།':'joined-answer'}
def digest(s):return hashlib.sha256(s.encode()).hexdigest()
def audit(source_dir,inv,prior,alignment):
    raw=(source_dir/'012-tagged.txt').read_bytes()
    assert hashlib.sha256(raw).hexdigest()==next(v['sha256'] for v in prior['volumes'] if v['volume']==12)
    lines=raw.decode('utf-8-sig').splitlines()
    clean=[re.sub(r'\[[^]]+\]','',x) for x in lines]
    text=''.join(clean); starts=[0]
    for line in clean:starts.append(starts[-1]+len(line))
    def loc(pos):
        i=bisect.bisect_right(starts,pos)-1
        return [i+1,pos-starts[i]]
    def position(r):
        x=starts[r['l']-1]+r['o']; assert text[x:].startswith(LABEL[r['label']]);return x
    groups={};blocks={}
    for tag in ['T7','T7a']:
        headings=[r for r in inv['rows'] if r['v']==12 and r['text']==tag and r['disposition']=='pre-ending-list-candidate']
        assert len(headings)==96 if tag=='T7' else len(headings)>=97
        result=[]
        for i,r in enumerate(headings[:96]):
            x=position(r)
            if i+1<len(headings):y=position(headings[i+1])
            else:y=text.index('ལུང་ཞུ་བ་ཆུང་ངུ་ཞེས་བྱ་བ',starts[1432])
            block=text[x:y]
            blocks[(tag,i+1)]=block
            marks=[]
            for m in Q.finditer(block):
                form=FORMS[m.group()]
                after=('ཉེས་བྱས་སོ' if form=='joined-answer' else block[m.end():].lstrip(' །').split('།',1)[0])
                # This is the immediately following shad clause, not necessarily
                # a complete answer or the legal conclusion.
                marks.append({'at':loc(x+m.start()),'form':form,'next_clause_sha256':digest(re.sub(r'\s+','',after))})
            result.append(dict(ordinal=i+1,id=r['id'],folio=r['f'],start=loc(x),end_exclusive=loc(y),block_sha256=digest(block),characters=len(block),marker_count=len(marks),markers=marks))
        groups[tag]=result
    pairs=[]
    for p in alignment['pairs']:
        a,b=p['short_ordinal'],p['long_ordinal'];s,l=groups['T7'][a-1],groups['T7a'][b-1]
        pairs.append({'short':a,'long':b,'short_markers':s['marker_count'],'long_markers':l['marker_count']})
    def cmp(p):return 'incomplete-more' if p['short_markers']>p['long_markers'] else 'complete-more' if p['short_markers']<p['long_markers'] else 'equal'
    repeats={}
    for side in ['short','long']:
        clusters=collections.defaultdict(list)
        for p in alignment['pairs']:
            w=p[side];clusters[w['candidate_verse']].append(w['ordinal'])
        repeats[side]=[v for k,v in clusters.items() if k and len(v)>1]
    # Directly checked windows are independent of marker counts.
    controls={
        ('T7',10):['ཕོ་ཉ་ལས་མིའི་ཆོས་བླ་མར་གྱུར་པ','ཅིར་འགྱུར་ལགས། ཉེས་པ་སྦོམ་པོ'],
        ('T7a',10):['ཕོ་ཉ་ལས་མི་ལས་བླ་མར་གྱུར་པ','ཐམས་ཅད་ཉེས་པ་སྦོམ་པོ'],
        ('T7',25):['དགེ་བསྙེན་མ་ཡིད་ཆེས་པའི་ཚིག','དྲི་བར་བྱའོ'],
        ('T7a',25):['དགེ་བསྙེན་མ་དད་པ','དྲི་བར་བྱའོ'],
        ('T7',31):['ཕོ་ཉ་ལས་གོས་སློང','སྨྱོན་མ་ལ་གོས་སློང་ན་ཅིར་འགྱུར་ལགས། ཉེས་བྱས་སོ'],
        ('T7a',31):['སྨྱོན་མ་ལས་གོས་ཤིག་བསླངས་ན་ཅིར་འགྱུར། ཉེས་བྱས་སོ'],
        ('T7a',32):['ཕྲིན་གྱིས་གོས་བསླངས'],
        ('T7',40):['སྲིན་བལ་གྱི་སྟན་སར་པ','དགེ་སློང་མ་ལ་ཡང་སྤང་བའི་ལྟུང་བྱེད་དུ་འགྱུར་རོ'],
        ('T7a',40):['སྲིན་བལ་ལས་གདིང་བ','དགེ་སློང་མ་དང་། དགེ་སློབ་མ་དང་། དགེ་ཚུལ་མ་དང་། དགེ་ཚུལ་ཕ་རྣམས་ལ་ཉེས་བྱས་སོ'],
        ('T7',42):['ལོ་དྲུག་ཚུན་ཆད','དགེ་སློང་མ་ལ་ནི་ཉེས་བྱས་སོ'],
        ('T7a',42):['ལོ་དྲུག་ཚུན་ཆད','དགེ་སློང་མ་ལ་ཉེས་བྱས་སོ'],
        ('T7',44):['བདེ་བར་གཤེགས་པའི་མཐོ','གདིང་བ་སར་པ'],
        ('T7',46):['ལུག་བལ་དཔག་ཚད་གསུམ'],
        ('T7',49):['གསེར་དང་དངུལ་ལེན'],
        ('T7',54):['ལྷུང་བཟེད་ལྷན་པ་ལྔ'],
        ('T7',72):['རྩོད་པ་ཆོས་བཞིན་དུ་སྦྱངས་པ'],
        ('T7',87):['བསྒོ་བ་རྣ་ལ་གཟོན'],
        ('T7',95):['གཙུག་ལག་ཁང་ཆེན་པོ་ཞིག་རྩིག'],
    }
    for k,terms in controls.items():
        for t in terms:assert t in blocks[k],(k,t)
    counts={tag:{'groups':len(g),'characters':sum(x['characters'] for x in g),'marker_forms':dict(collections.Counter(m['form'] for x in g for m in x['markers'])),'total_markers':sum(x['marker_count'] for x in g)} for tag,g in groups.items()}
    return {'groups':groups,'pair_marker_counts':pairs,'repeated_candidate_verse_groups':repeats,'counts':counts,'pair_count_comparison':dict(collections.Counter(cmp(p) for p in pairs)),'direct_controls':[{ 'tag':tag,'ordinal':i,'required_terms':terms} for (tag,i),terms in controls.items()]}
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--source-dir',required=True,type=Path);a.add_argument('--emit',action='store_true');a.add_argument('--record',default=RECORD,type=Path);v=a.parse_args()
    prior=json.loads((C/'uddana-derge-vinaya-review-20270101.json').read_text())
    inv=json.loads((C/'uddana-derge-variants-20270102.json').read_text())
    alignment=json.loads((C/'uddana-uttaragrantha-alignment-20270102.json').read_text())['alignment']
    result=audit(v.source_dir,inv,prior,alignment)
    if v.emit: print(json.dumps(result,ensure_ascii=False,separators=(',',':')))
    else:
        expected=json.loads(v.record.read_text());assert result==expected['audit']
        print('Replayed 192 mnemonic-group spans, all explicit question-marker candidates, and 18 direct controls against pinned source.')
