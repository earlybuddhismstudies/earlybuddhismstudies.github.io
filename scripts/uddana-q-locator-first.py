import re,json,collections,difflib,math
from pathlib import Path
import argparse
parser=argparse.ArgumentParser(description="Candidate locator only; compare results to images.")
parser.add_argument("D_register",type=Path)
parser.add_argument("Q105",type=Path)
parser.add_argument("output_dir",type=Path)
args=parser.parse_args()
r=args.output_dir
r.mkdir(parents=True,exist_ok=True)
A=json.loads(args.D_register.read_text())['alignment']
rec={}
for kind in ['short','long']:
    items=[x[kind] for x in A['pairs']]+[A['unpaired_'+kind]]
    if kind=='long':items+=[A['next_long']]
    rec[kind]=sorted(items,key=lambda a:a['ordinal'])
letters='k kh g gh ng c ch j ny T Th D Dh N t th d dh n p ph b bh m ts tsh dz dzh w zh z \' y r l sh Sh s h a'.split()
# Explicit codepoints; Tibetan consonants are codepoint sequential with reserved U+0F48, U+0F53 etc.
codes=[0xF40,0xF41,0xF42,0xF43,0xF44,0xF45,0xF46,0xF47,0xF49,0xF4A,0xF4B,0xF4C,0xF4D,0xF4E,0xF4F,0xF50,0xF51,0xF52,0xF53,0xF54,0xF55,0xF56,0xF57,0xF58,0xF59,0xF5A,0xF5B,0xF5C,0xF5D,0xF5E,0xF5F,0xF60,0xF61,0xF62,0xF63,0xF64,0xF65,0xF66,0xF67,0xF68]
assert len(codes)==len(letters)
base=dict(zip(codes,letters))
sub={k+0x50:v for k,v in base.items()}
vowels={0xF71:'',0xF72:'i',0xF73:'i',0xF74:'u',0xF75:'u',0xF76:'ri',0xF77:'ri',0xF78:'li',0xF79:'li',0xF7A:'e',0xF7B:'e',0xF7C:'o',0xF7D:'o',0xF7E:'m',0xF80:'i',0xF81:'i'}
# Handle Tibetan prefixes and suffixes using a small syllable grammar: base consonants before stack
# may be a prefix; root followed by no explicit vowel defaults to 'a'. For nonstacked consonants
# determine root by permitted prefix/root and suffix/second-suffix possibilities.
prefixes={'g':set('c ny t d n ts zh z y sh s'.split()),'d':set('k g ng p b m'.split()),'b':set('k g c t d ts zh z sh s'.split()),'m':set('kh g ng ch j ny th d n tsh dz'.split()),"'":set('kh g ch j th d ph b tsh dz'.split())}
suffixes=set("g ng d n b m ' r l s".split())
def syl(s):
    # Explicit vowel mark follows the root and all stack letters.
    x=[]; iroot=None; ivowel=None
    for ch in s:
        n=ord(ch)
        if n in base:x.append(base[n])
        elif n in sub:
            if x: x[-1]+=sub[n];iroot=len(x)-1
            else:x.append(sub[n]);iroot=0
        elif n in vowels:
            if x: x[-1]+=vowels[n];ivowel=len(x)-1
    if not x:return ''
    if ivowel is not None:return ''.join(x)
    if iroot is None:
        iroot=0
        if len(x)>=2 and x[0] in prefixes and x[1] in prefixes[x[0]]:
            # A two-letter ambiguous form can instead be a root+suffix; common root+suffix wins
            # except prefixes followed by a non-suffix; for three letters favor valid prefix/root.
            if len(x)>=3 or x[1] not in suffixes:iroot=1
    if x[iroot]!='a':x[iroot]+='a'
    return ''.join(x)
def tw(s):return [v for a in re.split('[\u0f0b\u0f0c\u0f0d-\u0f14\s]+',s) if (v:=syl(a))]
lines=args.Q105.read_text().splitlines()
q=[]; starts=[]
for i,l in enumerate(lines,1):
    if i>2420:break
    raw=l.split(': ',1)[1] if ': ' in l else l
    for mt in re.finditer(r"[a-zA-Z'+~]+",raw):
        token=mt.group().lower().replace('+','').replace('~','')
        q.append((i,mt.start(),token,raw[mt.start():mt.end()]))
        if mt.start()==0 or '/' in raw[max(0,mt.start()-5):mt.start()] or (len(q)>1 and q[-2][0]!=i):
            starts.append(len(q)-1)
def grams(a):
    s=''.join(a)
    return collections.Counter(s[i:i+3] for i in range(len(s)-2))
def sim(a,b):
    v=sum((a&b).values());return 2*v/(sum(a.values())+sum(b.values()) or 1)
def previous(i):
    return ' '.join(x[2] for x in q[max(0,i-3):i])
def mrk(i,kind):
    p=previous(i).split()
    if len(p)<2:return 'other'
    # exact and fuzzy (including malformed OCR)
    expect=('sdom','la') if kind=='short' else ('mdor','na')
    if tuple(p[-2:])==expect:return 'exact'
    if difflib.SequenceMatcher(None,''.join(p[-2:]),''.join(expect)).ratio()>=.55:return 'possible'
    return 'other'
def predict(k,d):
    anchors=([(3,2),(530,508),(681,652),(704,674),(1425,1342)] if k=='short' else [(1456,1372),(1877,1747),(1971,1826),(1986,1840),(2593,2372)])
    for (x,y),(xx,yy) in zip(anchors,anchors[1:]):
        if d<=xx:return y+(d-x)*(yy-y)/(xx-x)
    x,y=anchors[-2];xx,yy=anchors[-1];return y+(d-x)*(yy-y)/(xx-x)
allout={}
for kind,items in rec.items():
    out=[]
    for d in items:
        target=tw(d['opening_four']);g=grams(target);L=len(target);pred=predict(kind,d['line'])
        candidates=[]
        for i in starts:
            line=q[i][0]
            if abs(line-pred)>36:continue
            # Include words across folio boundaries with OCR segmentation variation.
            best=(-1,None)
            for n in [L-3,L,L+3]:
                if n<6:continue
                toks=[x[2] for x in q[i:i+n]]
                ratio=sim(g,grams(toks))
                if ratio>best[0]:best=(ratio,toks)
            score,toks=best;mark=mrk(i,kind)
            boosted=score+(.12 if mark=='exact' else .04 if mark=='possible' else 0)-abs(line-pred)*.003
            candidates.append((boosted,score,i,toks,mark))
        candidates.sort(reverse=True)
        cand=[]
        # Choose best, then distinct source positions separated by > one line or ~20 OCR syllables.
        for b,s,i,t,m in candidates:
            if any(abs(i-v['token_index'])<18 for v in cand):continue
            cand.append({'score':round(s,3),'rank_score':round(b,3),'token_index':i,'line':q[i][0],'folio':lines[q[i][0]-1].split('(')[0],'offset':q[i][1],'preceding':previous(i),'marker':m,'ocr_words':' '.join(t)})
            if len(cand)==3:break
        out.append({'ordinal':d['ordinal'],'D_folio':d['folio'],'D_line':d['line'],'predicted_Q_line':round(pred,1),'D_opening_wylie_approx':' '.join(target),'candidates':cand})
    allout[kind]=out
json.dump(allout,open(r/'alignment.json','w'),ensure_ascii=False,separators=(',',':'))
for kind,items in allout.items():
 print(kind,len(items),collections.Counter(x['candidates'][0]['marker'] for x in items))
 for x in items:
  a=x['candidates'][0];b=x['candidates'][1]
  if a['marker']!='exact' or a['score']<.55 or a['rank_score']-b['rank_score']<.05:print(x['ordinal'],x['D_folio'],x['predicted_Q_line'],a['folio'],a['marker'],a['score'],a['preceding'],a['ocr_words'][:75], 'gap',round(a['rank_score']-b['rank_score'],3), 'alt', b['folio'],b['score'])
