"""Reproducible candidate inventory; hits are not definitions.
Print source positions and short diagnostic windows (no corpus redistribution).
"""
import argparse, bisect, collections, html, json, pathlib, re, subprocess, unicodedata
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
P = pathlib.Path
def norm(t):
    return ''.join(c for c in unicodedata.normalize("NFD",t.lower()) if unicodedata.category(c) != 'Mn').replace('’',"'")
PAT={
 'pli':r'anapan[as]{0,2}sat|anapane\s+patissat|sato\s+(?:va\s+)?(?:assas|passas)|sabbakayap{1,2}atisamved|passambhay\w*\s+kayasankhar|assasissam|passasissam',
 'san':r'an[aā]p[aā]n[ao]?(?:s[am]?m?r?t|sm|sam|sati)|anapan|asvasaprasvas|asvasisya|prasvasisya|sarvakayapratisa[mn]ved|sarvakayasa[mn]skar|(?:asvas|prasvas)',
 'pgd':r'anapan|aṇapaṇ|anapaṇ|a[nm]apa[nm]|asvas|asvas|pr[aā]svas|asas|pasas',
 'xct':r'dbugs.{0,30}(?:dran|rig|shes|bsgom|sgom|gtong|rngub|dbyung)|(?:dran|rig|shes|sgom|rngub|dbyung).{0,30}dbugs|dbugs.{0,15}(?:ring|thung)|(?:ring|thung).{0,15}dbugs',
 'lzh':r'安[那哪]?般[那哪]?|阿那[般波][那哪]?|阿[那哪]波[那哪]|阿[泥尼]般|念息|息念|數息|数息|觀息|觀出入息|覺息|安般守意|出入息|入出息|出息.{0,30}入息|入息.{0,30}出息|長息.{0,30}短息|短息.{0,30}長息|息長.{0,30}息短|息短.{0,30}息長|繫(?:心|意).{0,5}鼻|(?:念|觀|知|覺|學).{0,5}(?:入息|出息)|(?:入息|出息).{0,5}(?:念|觀|知|覺|學)'
}
def language(path):
    parts=path.parts
    for v in ('pli','san','xct','lzh','pgd','gdh','pra'):
        if v in parts:return {'gdh':'pgd','pra':'pgd'}.get(v,v)
    return None
def scan_text(t,lang):
    # Map normalized characters back to source offsets.
    if lang in ('lzh','xct'):
        n=t; positions=None
    else:
        pieces=[]; positions=[]
        for i,c in enumerate(t):
            v=norm(c);pieces.append(v);positions.extend([i]*len(v))
        n=''.join(pieces)
    return [(m.start() if positions is None else positions[m.start()],m.end() if positions is None else positions[m.end()-1]+1,m.group()) for m in re.finditer(PAT[lang],n,re.I)]
def clusters(text,hits,dist=100):
    groups=[]
    for a,b,w in hits:
        if groups and a-groups[-1][1] <= dist:
            g=groups[-1];g[1]=b;g[2]+=1;g[3].add(w)
        else:groups.append([a,b,1,{w}])
    for a,b,n,words in groups:
        yield (a,b,n,sorted(words)[:8],text[max(a-20,0):min(a+65,len(text))].replace('\n',' '))
class H(HTMLParser):
    def __init__(self):super().__init__(convert_charrefs=True);self.buf=[];self.stack=[];self.skip=0;self.anchors=[]
    def handle_starttag(self,tag,attrs):
        if tag in ('script','style','head'):self.skip+=1
        if not self.skip:
            d=dict(attrs);anchor=d.get('id')
            if anchor:self.anchors.append((sum(map(len,self.buf)),anchor))
            if tag in ('p','div','li','br','h1','h2','h3','span'):self.buf.append(' ')
    def handle_endtag(self,tag):
        if tag in ('script','style','head'):self.skip=max(0,self.skip-1)
        if not self.skip and tag in ('p','div','li','h1','h2','h3','span'):self.buf.append(' ')
    def handle_data(self,data):
        if not self.skip:self.buf.append(data)
def xmltext(f):
    r=ET.parse(f).getroot();body=next((x for x in r.iter() if x.tag.rsplit('}',1)[-1]=='body'),None)
    if body is None:raise ValueError('Missing body: '+str(f))
    out=[];locs=[];pos=0
    def add(s):
        nonlocal pos
        if s:
            s=re.sub(r'\s+','',s);out.append(s);pos+=len(s)
    def walk(el):
        tag=el.tag.rsplit('}',1)[-1]
        if tag=='lb':
            if el.get('ed','T')=='T' and el.get('n'):locs.append((pos,el.get('n')))
            return
        if tag in ('note','rdg','mulu','anchor','pb','milestone','head','jhead','byline','del','sic','reg'):return
        if tag in ('g','gap'):add('□');return
        add(el.text)
        for c in el:walk(c);add(c.tail)
    walk(body);return ''.join(out),locs
def locate(locs,p):
    i=bisect.bisect_right(locs,(p,chr(0x10ffff)))-1
    return locs[i][1] if i>=0 else ''
def rev(p):return subprocess.check_output(['git','-C',str(p),'rev-parse','HEAD'],text=True).strip()
def main():
    a=argparse.ArgumentParser();a.add_argument('bilara',type=P);a.add_argument('sc',type=P);a.add_argument('cbeta',type=P);a.add_argument('output',type=P);args=a.parse_args()
    counts=collections.Counter();records=[];errors=[]
    def add(dataset,lang,path,loc,text,hits):
        if hits:
            records.append(dict(dataset=dataset,lang=lang,path=path,loc=loc,count=len(hits),matches=sorted({x[2] for x in hits})[:10],snippet=text[max(hits[0][0]-20,0):hits[0][0]+65]))
    for f in sorted((args.bilara/'root').rglob('*.json')):
        rel=f.relative_to(args.bilara);lang=language(rel)
        if 'sutta' not in rel.parts or not lang:continue
        counts['bilara:'+lang]+=1
        try:d=json.loads(f.read_text())
        except Exception as e:errors.append(str(rel)+': '+str(e));continue
        for k,t in d.items():
            if isinstance(t,str):add('bilara',lang,str(rel),k,t,scan_text(t,lang))
    for f in sorted((args.sc/'html_text').rglob('*.html')):
        rel=f.relative_to(args.sc);lang=language(rel)
        if 'sutta' not in rel.parts or not lang or 'en' in rel.parts:continue
        counts['sc-data:'+lang]+=1
        h=H();h.feed(f.read_text());t=''.join(h.buf);hits=scan_text(t,lang)
        for a,b,n,words,snippet in clusters(t,hits,180):
            records.append(dict(dataset='sc-data',lang=lang,path=str(rel),loc=locate(h.anchors,a),count=n,matches=words,snippet=snippet))
    # Scan both complete Āgama volumes, then only targeted comparison texts outside them.
    fs=list((args.cbeta/'T/T01').glob('*.xml'))+list((args.cbeta/'T/T02').glob('*.xml'))
    for num in ['T15n0602','T15n0606','T15n0614','T22n1425','T23n1435','T24n1448']:
        fs+=list((args.cbeta/'T'/num[:3]).glob(num+'*.xml'))
    for f in sorted(set(fs)):
        rel=f.relative_to(args.cbeta);counts['cbeta:lzh']+=1
        try:t,locs=xmltext(f)
        except Exception as e:errors.append(str(rel)+': '+str(e));continue
        for a,b,n,words,snippet in clusters(t,scan_text(t,'lzh'),100):
            records.append(dict(dataset='cbeta',lang='lzh',path=str(rel),loc=locate(locs,a),end=locate(locs,b),count=n,matches=words,snippet=snippet))
    # Preserve exact relations for every known direct Pāli/Chinese seed.
    seeds={'mn10','dn22','mn62','mn118','mn119','an10.60','an9.1','an9.3','an6.115','ud4.1','iti85','thag10.3','an5.96','an5.97','an5.98','an1.302','an1.491','sn46.66','ma81','ma98','ma56','ma57','ea17.1','sa746'}|{'sn54.'+str(i) for i in range(1,21)}|{'sa'+str(i) for i in range(801,816)}
    edges=[]
    def walk(s,node):
        if not isinstance(node,dict):return
        for kind,targets in node.items():
            if kind=='sections' and isinstance(targets,dict):
                for anchor,child in targets.items():walk(anchor,child)
            elif isinstance(targets,list):
                for dst in targets:
                    if isinstance(dst,str) and ({s.split('#')[0],dst.split('#')[0]}&seeds):edges.append([s,kind,dst])
    data=json.loads((args.sc/'relationship/new_parallels.json').read_text())
    for s,node in data.items():walk(s,node)
    out=dict(revisions={'bilara':rev(args.bilara),'sc-data':rev(args.sc),'cbeta':rev(args.cbeta)},files=dict(counts),errors=errors,relations=sorted(set(map(tuple,edges))),records=records)
    args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2))
    print('AUDIT META',json.dumps({k:v for k,v in out.items() if k not in ('records','relations')},ensure_ascii=False))
    print('AUDIT COUNTS',json.dumps(dict(collections.Counter(r['dataset']+':'+r['lang'] for r in records)),ensure_ascii=False))
    for e in out['relations']:print('REL',json.dumps(e,ensure_ascii=False))
    for r in records:
        # known Pāli hits have already been reviewed; show all new-language inventory in logs.
        if r['lang']!='pli':print('HIT',json.dumps(r,ensure_ascii=False,separators=(',',':')))
    if errors:raise SystemExit('Corpus parse errors')
    assert all(counts[k] for k in ('bilara:pli','cbeta:lzh','sc-data:san','sc-data:xct')),counts
if __name__=='__main__':main()
