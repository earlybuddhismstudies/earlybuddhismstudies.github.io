"""Locate independently specified lexical cues in parallel witnesses.
Output references and offsets only. A matching position is not a translation.
"""
from pathlib import Path
import json
import re
import sys
import subprocess
from cbeta_corpus import extract,digest

REV = 'f77b67d6433076bbde3649d0a7c733ca8ed5b49c'
PLI = dict(zip(
    'long short whole_body calm_body joy ease mental_formation calm_mental mind brighten steady free impermanence fading cessation relinquishment'.split(),
    'dīghaṁ rassaṁ sabbakāyapaṭisaṁvedī passambhayaṁ_kāyasaṅkhāraṁ pītipaṭisaṁvedī sukhapaṭisaṁvedī cittasaṅkhārapaṭisaṁvedī passambhayaṁ_cittasaṅkhāraṁ cittapaṭisaṁvedī abhippamodayaṁ_cittaṁ samādahaṁ_cittaṁ vimocayaṁ_cittaṁ aniccānupassī virāgānupassī nirodhānupassī paṭinissaggānupassī'.split(),strict=True))
# Each location has its own search vocabulary. Keep distinct labels for the
# disputed third cue and for the final four Chinese readings.
PROFILES = {
    'sa803': {
        'pT02p0206a1504': dict(long='息長',short='息短',whole_body='一切身入息',
            calm_body='身行息入息',joy='覺知喜',ease='覺知樂',mental_formation='覺知心行(?=，)',
            calm_mental='覺知心行息',mind='覺知心(?=，)',brighten='心悅',steady='心定',
            free='心解脫',impermanence='觀察無常',cutting='觀察斷',desirelessness='觀察無欲',cessation='觀察滅')},
    'sa810': {
        'pT02p0208a1805': dict(long='若長',short='若短',all_body_formations='一切身行覺知',calm_body='身行休息'),
        'pT02p0208b0109': dict(joy='喜覺知',ease='樂覺知',mental_formation='心行覺知',
            calm_mental='心行息覺知',mind='心覺知',brighten='心悅',steady='心定',free='心解脫'),
        'pT02p0208b0914': dict(impermanence='無常',cutting='斷',desirelessness='無欲',cessation='滅')},
    'sa815': {'pT02p0209c1316':dict(abbreviation='乃至觀滅出息')},
}


def locate(blocks,rules):
    hits=[]
    seen=set()
    for ref,raw in blocks:
        if ref not in rules:
            continue
        if ref in seen:
            raise ValueError('Repeated block '+ref)
        seen.add(ref)
        # Keep punctuation and match barriers. Preserve offsets through line wraps.
        pos=[i for i,c in enumerate(raw) if not c.isspace()]
        text=''.join(raw[i] for i in pos).lower()
        current=[]
        for label,pattern in rules[ref].items():
            for m in re.finditer(pattern,text):
                current.append(dict(label=label,ref=ref,start=pos[m.start()],end=pos[m.end()-1]+1))
        hits.extend(sorted(current,key=lambda h:h['start']))
    if seen!=rules.keys():
        raise ValueError('Missing source block '+str(rules.keys()-seen))
    return hits


def first_hits(hits):
    seen={}
    for h in hits:
        seen.setdefault(h['label'],h)
    return list(seen.values())


def compare(left,right):
    a,b=first_hits(left),first_hits(right)
    def cell(rows,i):
        return rows[i] if i<len(rows) else None
    return [dict(position=i+1,left=cell(a,i),right=cell(b,i))
            for i in range(max(len(a),len(b)))]


def differences(left,right):
    a,b=([h['label'] for h in first_hits(side)] for side in (left,right))
    return dict(left_only=[key for key in a if key not in b],
                right_only=[key for key in b if key not in a],
                shifted=[dict(label=k,left=a.index(k)+1,right=b.index(k)+1)
                         for k in a if k in b and a.index(k)!=b.index(k)])


def analyze(pali,witnesses):
    refs={f'mn118:{n}.{m}' for n in range(18,22) for m in range(1,5)}
    rules={ref:{label:word.replace('_','') for label,word in PLI.items()} for ref in refs}
    hits={'mn118':locate(pali.items(),rules)}
    for uid,profile in PROFILES.items():
        hits[uid]=locate(witnesses[uid],profile)
    for uid,items in hits.items():
        expected=set(PLI) if uid=='mn118' else {k for d in PROFILES[uid].values() for k in d}
        if {h['label'] for h in items}!=expected:
            raise ValueError('Check cue coverage for '+uid+' '+str(expected-{h['label'] for h in items}))
        print('Witness',uid,len(items),[h['label'] for h in first_hits(items)])
    return dict(status='lexical candidates for review',hits=hits,
        positions={uid:compare(hits['mn118'],hits[uid]) for uid in ('sa803','sa810')},
        differences={uid:differences(hits['mn118'],hits[uid]) for uid in ('sa803','sa810')},
        excluded={'sa815':'abbreviated, no reconstruction'},
        offsets='zero-based Unicode code points, exclusive end in the extracted block or original Pali segment')


def main(bilara,folder,maps,out):
    revision=subprocess.check_output(['git','-C',str(bilara),'rev-parse','HEAD'],text=True).strip()
    if revision!=REV:
        raise ValueError('Unexpected Bilara revision')
    raw=(bilara/'root/pli/ms/sutta/mn/mn118_root-pli-ms.json').read_bytes()
    sources={}
    witnesses={}
    for row,blocks in extract(folder,maps,list(PROFILES)):
        uid,=row['members']
        sources[uid]=row['source_id']
        witnesses[uid]=blocks
    report=analyze(json.loads(raw),witnesses)
    manifest=json.loads((folder/'manifest.json').read_bytes())
    report.update(bilara=revision,pali_sha256=digest(raw),cbeta=manifest['commit'],
                  sources=sources,profile_sha256=digest(Path(__file__).read_bytes()))
    out.write_text(json.dumps(report,indent=2)+'\n')


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
