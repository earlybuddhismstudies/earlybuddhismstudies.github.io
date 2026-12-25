"""Verify declared Bilara spans and distinguish indexed vocabulary from quotations."""
from collections import Counter
import json
from pathlib import Path
import re
import sqlite3
import subprocess
import sys
import unicodedata


def normal(text):
    return ' '.join(unicodedata.normalize('NFC',text).split())


def difference(before,after):
    if before==after:
        return 'exact'
    a,b = normal(before),normal(after)
    if a==b:
        return 'spacing-or-unicode'
    if a.replace('ṃ','ṁ')==b.replace('ṃ','ṁ'):
        return 'niggahita'
    def words(text):
        return re.findall(r'…|\.{3}|\w+',text.casefold())
    if words(a)==words(b):
        return 'case-or-punctuation'
    return 'wording-review'


def declared(db,addresses,text):
    parts,refs = [],[]
    last = {}
    for span in addresses.split():
        m = re.fullmatch(r'([a-z]+\d+(?:[.-]\d+)*):(\d+(?:\.\d+)+)(?:–(\d+(?:\.\d+)+))?',span)
        if not m:
            raise ValueError('Malformed Bilara range '+span)
        uid,start,end = m.groups()
        a,b = uid+':'+start,uid+':'+(end or start)
        rows = db.execute("""SELECT id,ref,original,scope,heading FROM segments
            WHERE id BETWEEN (SELECT id FROM segments WHERE ref=?)
            AND (SELECT id FROM segments WHERE ref=?) ORDER BY id LIMIT 301""",(a,b)).fetchall()
        if (not rows or len(rows)>300 or rows[0][0]<=last.get(uid,-1) or rows[0][1]!=a or rows[-1][1]!=b
                or any(scope!='core' or heading or not ref.startswith(uid+':') or not normal(body)
                       for _,ref,body,scope,heading in rows)):
            raise ValueError('Check segment boundaries '+span)
        last[uid] = rows[-1][0]
        parts.extend(body.strip() for _,_,body,_,_ in rows)
        refs.extend(ref for _,ref,_,_,_ in rows)
    if not refs:
        raise ValueError('Empty reference')
    mode = difference(text,' '.join(parts))
    return dict(status='declared-match' if mode in ('exact','spacing-or-unicode') else 'declared-review',
                comparison=mode,refs=refs,ranges=addresses.split())


# Human-reviewed keyword locators. Each surface form must still occur at its
# own address. Context locators do not reconstruct an abbreviated passage.
KEYWORDS = {
    'sn22.53': {'saññā':('2.2','saññāya'), 'viññāṇa':('1.3','viññāṇaṁ'),
                'nandi':('1.3','nandūpasecanaṁ')},
    'sn22.57': {'saññā':('10.1','saññā'), 'samudaya':('10.5','saññāsamudayo'),
                'nirodha':('10.6','saññānirodho'), 'assāda':('1.5','assādaṁ'),
                'ādīnava':('1.5','ādīnavaṁ'), 'nissaraṇa':('1.5','nissaraṇaṁ')},
    'sn22.82': {'phassa':('7.8','phasso'), 'saññākkhandha':('7.8','saññākkhandhassa'),
                'vedanākkhandha':('7.7','vedanākkhandhassa'), 'saṅkhārakkhandha':('7.9','saṅkhārakkhandhassa')},
    'sn22.100': {'saññā':('1.7','saññaṁ'), 'upādāna':('1.10','pañcupādānakkhandhe'),
                 'attā':('1.5','attā')},
}
LIMITS = {
    'sn22.53':'1.3 describes form. Perception at 1.5 is abbreviated.',
    'sn22.57':'1.5 describes form. See 1.7 and 10.8 for abbreviation. Do not supply omitted clauses.',
    'sn22.100':'1.5 describes form. Perception at 1.7 is abbreviated. The term for clinging occurs within a compound.',
}


def editorial(db,page,offset,text):
    # Only explicitly labelled lists with a local, linked primary discourse qualify.
    pre = page[max(0,offset-1000):offset]
    label = re.search(r'<label>PĀLI · (Selected terms|Selected compounds|Keywords \(editorial\))</label>\s*$',pre)
    if not label:
        return
    article = pre[pre.rfind('<article '):]
    terms = [normal(t) for t in re.split('[;·]',text)]
    if not article.startswith('<article ') or '</article>' in article or len(terms)<2 or not all(
            re.fullmatch(r'[^\W\d_]+(?: [^\W\d_]+){0,2}',t) for t in terms):
        return
    match = re.search(r'\b(MN|AN|DN|SN) (\d+(?:\.\d+)?)\b',article)
    if not match:
        return
    uid = match[1].lower()+match[2]
    tail = page[offset:offset+10000].split('</article>')[0]
    if not re.search(r'href="https://suttacentral\.net/'+re.escape(uid)+r'(?=[/#"])',tail):
        return
    rows = db.execute("""SELECT ref,original FROM segments WHERE ref>=? AND ref<?
                        AND scope='core' AND heading=0 ORDER BY id""",(uid+':',uid+';')).fetchall()
    if not rows:
        return
    def tokens(value):
        return ' '+' '.join(re.findall(r'[^\W\d_]+',normal(value).casefold().replace('ṃ','ṁ')))+' '
    found = {}
    for term in terms:
        variants = [term]
        if label[1]=='Selected compounds':
            variants.append(term+'ṁ')
        found[term] = [ref for ref,body in rows if any(tokens(v) in tokens(body) for v in variants)][:3]
    locators = {}
    if label[1]=='Keywords (editorial)' and terms==list(KEYWORDS.get(uid,{})):
        actual = dict(rows)
        for term,(segment,word) in KEYWORDS[uid].items():
            ref = uid+':'+segment
            if tokens(word) in tokens(actual.get(ref,'')):
                locators[term] = dict(ref=ref,form=word)
        status = 'editorial-keywords' if len(locators)==len(terms) else 'term-review'
    else:
        status = 'term-review' if not all(found.values()) else 'editorial-terms'
    return dict(status=status,keyword_locators=locators,context_limit=LIMITS.get(uid),
                label=label[1],discourse=uid,term_locations=found,
                candidates=list(dict.fromkeys(r for hits in found.values() for r in hits[:1])))


def compare_editions(old,new):
    shared = [k for k in old if k in new]
    changed = {k:difference(old[k],new[k]) for k in shared if old[k]!=new[k]}
    removed = sorted(old.keys()-new.keys())
    added = sorted(new.keys()-old.keys())
    order = shared!=[k for k in new if k in old]
    return dict(identical=bool(old) and old==new and not order,segment_count=len(new),
                removed=removed,added=added,reordered=order,changed=changed,
                same_joined_wording=normal(' '.join(old.values()))==normal(' '.join(new.values())))


def report(db,quotes,previous):
    meta = dict(db.execute('SELECT * FROM metadata'))
    if quotes['corpus']['commit']!=meta['commit']:
        raise ValueError('Current edition mismatch')
    editions = []
    ledger = json.loads(Path('scripts/concept-reviews.json').read_text())
    checks = {(r['base'],r['originals']['bilara']) for r in ledger
              if r['originals']['bilara']!=meta['commit']}
    checks.add(('mn61',previous))
    for uid,pin in sorted(checks):
        if not re.fullmatch('[a-f0-9]{40}',pin):
            raise ValueError('Invalid earlier edition')
        rows = db.execute("""SELECT ref,original,file FROM segments WHERE ref>=? AND ref<?
                              AND scope='core' ORDER BY id""",(uid+':',uid+';')).fetchall()
        files = {f for _,_,f in rows}
        if len(files)!=1:
            raise ValueError('Check source file '+uid)
        path = 'root/pli/ms/sutta/'+files.pop()
        raw = subprocess.check_output(['git','-C','bilara','show',pin+':'+path])
        old = {k:v for k,v in json.loads(raw).items() if k.startswith(uid+':')}
        new = {k:v for k,v,_ in rows}
        editions.append(dict(uid=uid,previous=pin,file=path,**compare_editions(old,new)))
    entries = [r for r in quotes['rows'] if 'ranges' in r or 'term_locations' in r]
    result = dict(revision=quotes['revision'],bilara=meta['commit'],editions=editions,
                  totals=Counter(r['status'] for r in entries),entries=entries)
    Path('source-verification.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(result['totals'],[(x['uid'],x['identical']) for x in editions])
    if any(not x['identical'] for x in editions):
        print('::warning::Review Bilara differences in source-verification.json')


if __name__=='__main__':
    with sqlite3.connect('file:corpus.sqlite?mode=ro',uri=True) as db:
        report(db,json.loads(Path('concept-quotes.json').read_text()),sys.argv[1])
