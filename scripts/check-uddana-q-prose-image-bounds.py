"""Conservative D/Q explicit question/answer OCR screen; no semantic adjudication."""
import re,json,collections,difflib,bisect,hashlib,sys
from pathlib import Path
from functools import lru_cache
# Use exact source inputs and prior outputs. The approx transliteration is locator-only.
D=Path(sys.argv[1]);Q=Path(sys.argv[2]);audit=Path(sys.argv[3]);alignment=Path(sys.argv[4]);roman=Path(sys.argv[5]);out=Path(sys.argv[6]);controls_path=Path(sys.argv[7]);controls=json.loads(controls_path.read_text())["controls"]
# import the conversion helper only (no execution of alignment program):
s=roman.read_text();ns={}
exec('import re\n'+s[s.index("letters="):s.index("lines=")],ns)
tw=ns['tw']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
rawD=D.read_text(encoding='utf-8-sig').splitlines();cleanD=[re.sub(r'\[[^]]+\]','',x) for x in rawD];ds=''.join(cleanD);di=[0]
for l in cleanD:di.append(di[-1]+len(l))
qa=json.loads(audit.read_text());qa=qa.get('audit',qa)
al=json.loads(alignment.read_text());al=al.get('rows',al)
ql=Q.read_text().splitlines();qr=[l.split(': ',1)[1] if ': ' in l else l for l in ql[:2420]]
q=[]
for i,l in enumerate(qr,1):
 for m in re.finditer(r"[a-zA-Z'+~]+",l):
  q.append((i,m.start(),m.group().lower().replace('+','').replace('~','')))
def dq_pos(x):return [bisect.bisect_right(di,x),x-di[bisect.bisect_right(di,x)-1]]
formsD=[('forfeiture',r'^སྤང་བར་འགྱུར'),('forfeiture',r'^སྤང་བའི་ལྟུང་བྱེད'),('pācittika',r'^ལྟུང་བྱེད'),('wrongdoing',r'^ཉེས་བྱས'),('no-offence',r'^(?:ལྟུང་བ|ཉེས་པ)་མེད'),('offence-unspecified',r'^ལྟུང་བའོ'),('grave-offence',r'^སྦོམ་པོ'),('defeat',r'^ཕམ་པ'),('community-remnant',r'^དགེ་འདུན་ལྷག་མ')]
formsQ=[('forfeiture',r"^spang bar 'gyur"),('forfeiture',r"^spang ba'i ltung byed"),('pācittika',r"^ltung byed"),('wrongdoing',r"^nyes byas"),('no-offence',r"^(?:ltung ba|nyes pa) med"),('offence-unspecified',r"^ltung ba'o"),('grave-offence',r"^sbom po"),('defeat',r"^pham pa"),('community-remnant',r"^dge 'dun lhag ma")]
def cl(x,forms):return next((k for k,p in forms if re.search(p,x)),None)
def dqs(g):
 a,b=g['start'],g['end_exclusive'];x=di[a[0]-1]+a[1];y=di[b[0]-1]+b[1];z=ds[x:y];out=[]
 for m in re.finditer(r"ཅིར་འགྱུར(?:་ལགས)?[་།\s]+",z):
  aft=z[m.end():].lstrip(' །');ans=aft.split('།')[0];before=z[max(0,m.start()-450):m.start()]
  out.append({'pos':dq_pos(x+m.start()),'answer':ans,'class':cl(aft,formsD),'ctx':' '.join(tw(before)[-30:]),'question_tail':before[-280:]})
 return out
def qqs(x,y):
 out=[]
 for i in range(x,y-2):
  if q[i][2] not in ('cir','cing') or q[i+1][2]!="'gyur":continue # exact common and recurrent OCR cing
  j=i+2
  if q[j][2]=='lags':j+=1
  if j>=y:continue
  # retain raw original line and next few tokens; exact labels only
  a=' '.join(t[2] for t in q[j:min(j+12,y)])
  out.append({'pos':[q[i][0],q[i][1]],'folio':ql[q[i][0]-1].split('(')[0],'answer':a,'class':cl(a,formsQ),'ctx':' '.join(t[2] for t in q[max(x,i-30):i]),'ocr':ql[q[i][0]-1]})
 return out
@lru_cache(maxsize=100000)
def grams(a):
 a=''.join(a.split());return collections.Counter(a[i:i+3] for i in range(len(a)-2))
def sim(a,b):
 x,y=grams(a),grams(b);return 2*sum((x&y).values())/(sum(x.values())+sum(y.values()) or 1)
def align(a,b):
 # Dynamic sequence align explicit formula hits; no answer class in score.
 n,m=len(a),len(b); s=[[0]*(m+1) for _ in range(n+1)]; back=[[0]*(m+1) for _ in range(n+1)]
 for i in range(1,n+1):s[i][0]=-.25*i;back[i][0]=1
 for j in range(1,m+1):s[0][j]=-.25*j;back[0][j]=2
 for i in range(1,n+1):
  for j in range(1,m+1):
   v=sim(a[i-1]['ctx'],b[j-1]['ctx'])
   best=max((s[i-1][j-1]+v-.40,0) if v>=.49 else (-100000,0),(s[i-1][j]-.25,1),(s[i][j-1]-.25,2))
   s[i][j],back[i][j]=best
 i,j=n,m;out=[]
 while i or j:
  v=back[i][j]
  if v==0:out.append((i-1,j-1,sim(a[i-1]['ctx'],b[j-1]['ctx'])));i-=1;j-=1
  elif v==1:i-=1
  else:j-=1
 return out[::-1]
results={};diagnostics=[]
for k in ('short','long'):
 v=al[k];g=qa['groups']['T7' if k=='short' else 'T7a'];rows=[]
 for i,d in enumerate(g):
  def bound(ordinal):
   z=controls[k].get(str(ordinal))
   if z:
    return (z.get('token'),z.get('Q_location'),z['status'])
   if ordinal>len(v):return (None,None,'missing')
   z=v[ordinal-1]['selected']
   if z['marker']=='exact' and z['score']>=.72:
    x=z['token_index']-2;want=('sdom','la') if k=='short' else ('mdor','na')
    assert tuple(t[2] for t in q[x:x+2])==want
    return (x,z['folio'],'strict candidate')
   return (None,z['folio'],'unresolved')
  x,af,ast=bound(i+1);y,bf,bst=bound(i+2)
  if x is None or y is None:rows.append({'ordinal':i+1,'status':'boundary not eligible','Q_candidate_bounds':[af,bf]});continue
  assert x<y,(k,i+1,x,y)
  aa,bb={'folio':af},{'folio':bf}
  bounds_status=[ast,bst]
  da=dqs(d);qb=qqs(x,y);pairs=align(da,qb)
  diffs=[]
  for ii,jj,ss in pairs:
   if not da[ii]['class'] or not qb[jj]['class'] or da[ii]['class']==qb[jj]['class']:continue
   z={'version':k,'ordinal':i+1,'similarity':round(ss,4),'D':da[ii],'Q':qb[jj]}
   diffs.append(z);diagnostics.append(z)
  counts={'D_formula_hits':len(da),'Q_formula_hits':len(qb),'matched_by_locator':len(pairs),'pairs_classified':sum(bool(da[ii]['class'] and qb[jj]['class']) for ii,jj,_ in pairs),'differing_class_candidates':len(diffs)}
  rows.append({'ordinal':i+1,'status':'screened OCR and D e-text; candidate only','D_group':d['id'],'Q_candidate_bounds':[aa['folio'],bb['folio']],'Q_token_bounds':[x,y],'boundary_status':bounds_status,'counts':counts,'D_class_counts':dict(collections.Counter(z['class'] or 'unclassified' for z in da)),'Q_class_counts':dict(collections.Counter(z['class'] or 'unclassified' for z in qb)),'candidate_differences':diffs})
 results[k]=rows
sumry={k:{'total':len(v),'screened':sum('counts' in z for z in v),'counts':{key:sum(z.get('counts',{}).get(key,0) for z in v) for key in ['D_formula_hits','Q_formula_hits','matched_by_locator','pairs_classified','differing_class_candidates']}} for k,v in results.items()}
res={'method':'Strict exact OCR marker or image-controlled approximate heading boundary (these are separate grades), explicit question formula, classifiable answer incipits and monotonic approximate question-context trigram alignment. Classifications based on exact lexemes and not answer text as alignment criterion; OCR cing accepted as recurrent possible cir. Unclassified responses and all non-eligible spans remain open. No result a verified parallel or variant without direct checks.','source_hashes':{str(x.name):sha(x) for x in [D,Q,audit,alignment,roman,controls_path]},'summary':sumry,'groups':results}
out.write_text(json.dumps(res,ensure_ascii=False,separators=(',',':'))+'\n')
print(json.dumps(sumry,indent=2))
for z in sorted(diagnostics,key=lambda z:z['similarity'],reverse=True)[:55]:
 print(z['version'],z['ordinal'],z['similarity'],z['D']['pos'],z['Q']['folio'],z['D']['class'],'=>',z['Q']['class'],z['D']['ctx'][-105:], '|',z['Q']['ctx'][-105:])
