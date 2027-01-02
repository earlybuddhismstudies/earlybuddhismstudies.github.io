"""Find candidate locations in Q105/Q106 for D T7a continuation; locator only."""
import json,re,hashlib,collections,difflib,bisect,sys
from pathlib import Path
src=Path(sys.argv[1]);qfiles=[Path(sys.argv[2]),Path(sys.argv[3])];inv=Path(sys.argv[4]);roman=Path(sys.argv[5]);out=Path(sys.argv[6])
s=roman.read_text();ns={};exec('import re\n'+s[s.index('letters='):s.index('lines=')],ns);tw=ns['tw']
sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
labels={"mdor na":"མདོར་ན།","bsdus pa'i mdo sde":"བསྡུས་པའི་མདོ་སྡེ།","sdom la":"སྡོམ་ལ།"}
rows=[r for r in json.loads(inv.read_text())['rows'] if r['text']=='T7a']
ds={}
for v in [12,13]:
 lines=[re.sub(r'\[[^]]+\]','',x) for x in (src/f'{v:03}-tagged.txt').read_text(encoding='utf-8-sig').splitlines()];off=[0]
 for x in lines:off.append(off[-1]+len(x))
 ds[v]=(''.join(lines),off)
def grams(words):
 s=''.join(words);return collections.Counter(s[i:i+3] for i in range(len(s)-2))
def sim(a,b):
 return 2*sum((a&b).values())/(sum(a.values())+sum(b.values()) or 1)
def opening(r):
 text,off=ds[r['v']];a=off[r['l']-1]+r['o'];label=labels[r['label']]
 assert text[a:a+len(label)]==label,(r,text[a:a+len(label)])
 tail=re.sub(r'\{[^}]+\}','',text[a+len(label):a+len(label)+1300]);cl=[re.sub(r'\s+','',c) for c in tail.split('།') if c.strip()]
 st='།'.join(cl[:4]);assert hashlib.sha256(st.encode()).hexdigest()==r['opening_four_clause_sha256'],r['id']
 return st
results=[]
for v,f in zip([12,13],qfiles):
 lines=f.read_text().splitlines();q=[];starts=[];mark=[];indices=[]
 for ln,l in enumerate(lines,1):
  raw=l.split(': ',1)[1] if ': ' in l else l;indices.append(len(q))
  for m in re.finditer(r"[a-zA-Z'+~]+",raw):
   i=len(q);t=m.group().lower().replace('+','').replace('~','');q.append((ln,m.start(),t))
   if i>=2 and q[i-2][2] in ('mdor','mdo','mdod','mdon','mngo','mdong','mdongon','mdang','medongon','mngongon','mdangan') and q[i-1][2] in ('na','ma','nas','nan','lo'):mark.append(i)
   if i>=2 and (m.start()==0 or '/' in raw[max(0,m.start()-5):m.start()] or q[i-1][2] in ('mdongon','mdangan','mngongon','medongon','mdor','mdon')):starts.append(i)
 markset=set(mark);allstart=sorted(set(starts)|markset);startlines=[q[i][0] for i in allstart];marklines=[q[i][0] for i in mark]
 print('volume',v,'OCR candidates',len(mark),'clause candidates',len(allstart),flush=True)
 my=[]
 for n,r in enumerate(rows,1):
  if n<97 or r['v']!=v:continue
  st=opening(r);target=tw(st);my.append((n,r,st,target,grams(target)))
 def predict(l):
  if v==12:return 2380+(l-2601)*(len(lines)-2380)/(4813-2601)
  knots=[(3,2),(2916,2808),(3701,3549),(4947,4659),(4989,len(lines))]
  for (a,b),(c,d) in zip(knots,knots[1:]):
   if l<=c:return b+(l-a)*(d-b)/(c-a)
  return len(lines)
 cache={}
 def score(i,L,g):
  # fixed-length, additional ±3 token checks for top contenders
  a=(i,L)
  gg=cache.get(a)
  if gg is None:
   gg=grams([x[2] for x in q[i:i+L]]);cache[a]=gg
   if len(cache)>60000:cache.clear()
  return sim(g,gg)
 # high-confidence anchors using only markers within +/- 120 linear rows
 anchors=[]
 for n,r,st,t,g in my:
  pred=predict(r['l']);aa=bisect.bisect_left(marklines,pred-140);bb=bisect.bisect_right(marklines,pred+140)
  ranked=sorted([(score(i,len(t),g),i) for i in mark[aa:bb]],reverse=True)
  if ranked and ranked[0][0]>.84 and (len(ranked)==1 or ranked[0][0]-ranked[1][0]>.075):anchors.append((r['l'],q[ranked[0][1]][0],n,round(ranked[0][0],3)))
 # monotonic longest increasing path, include start/end physical boundaries
 anchor0=[(2601,2380,97,1),(4813,len(lines),-1,1)] if v==12 else [(3,2,253,1),(4989,len(lines),-1,1)]
 anchors=[x for x in anchors if anchor0[0][0]<x[0]<anchor0[1][0] and anchor0[0][1]<x[1]<anchor0[1][1]]
 if v==13:
  anchors=[x for x in anchors if x[0] not in (2916,3701,4947)]+[(2916,2808,387,1),(3701,3549,426,1),(4947,4659,428,1)]
  anchors.sort()
 paths=[]
 for i,a in enumerate(anchors):
  prev=[paths[j] for j,b in enumerate(anchors[:i]) if b[1]<a[1]]
  paths.append((max(prev,key=len) if prev else [])+[a])
 anchors=[anchor0[0]]+(max(paths,key=len) if paths else [])+[anchor0[-1]]
 print('anchors',len(anchors),anchors[:4],anchors[-3:],flush=True)
 def pred2(l):
  for a,b in zip(anchors,anchors[1:]):
   if l<=b[0]:return a[1]+(l-a[0])*(b[1]-a[1])/(b[0]-a[0])
  return predict(l)
 vv=[]
 for n,r,st,t,g in my:
  pred=pred2(r['l']);aa=bisect.bisect_left(startlines,pred-30);bb=bisect.bisect_right(startlines,pred+30)
  L=len(t)
  cand=[]
  for i in allstart[aa:bb]:
   ln=q[i][0];sc=score(i,L,g);b=sc+(.10 if i in markset else 0)-abs(ln-pred)*.009
   cand.append((b,sc,i))
  cand.sort(reverse=True);top=[]
  for _,_,i in cand[:60]:
   if any(abs(i-c['token_index'])<8 for c in top):continue
   sc=max(score(i,nn,g) for nn in (L-3,L,L+3) if nn>5);ln=q[i][0]
   exact=(q[i-2][2],q[i-1][2])==('mdor','na') if i>=2 else False
   mk='exact mdor na' if exact else ('possible marker' if i in markset else 'other')
   b=sc+(.10 if i in markset else 0)-abs(ln-pred)*.009
   top.append({'token_index':i,'score':round(sc,4),'rank':round(b,4),'Q_line':ln,'Q_folio':lines[ln-1].split('(')[0],'Q_offset':q[i][1],'preceding':' '.join(x[2] for x in q[max(0,i-5):i]),'cue_approx':' '.join(x[2] for x in q[i:i+L]),'marker':mk})
  top.sort(key=lambda c:-c['rank'])
  vv.append({'ordinal':n,'D':r,'D_opening_tibetan':st,'D_opening_approx':' '.join(t),'prediction_Q_line':round(pred,2),'candidates':top[:16]})
 # Monotonic selection, alternatives retained. Approximate, not evidence of order by itself.
 scores=[[(c['rank'],None) for c in vv[0]['candidates']]]
 for a,b in zip(vv,vv[1:]):
  ss=[]
  for c in b['candidates']:
   poss=[(sc+c['rank'],j) for j,(sc,par) in enumerate(scores[-1]) if c['token_index']>a['candidates'][j]['token_index']+8]
   ss.append(max(poss,default=(-1e9,None)))
  scores.append(ss)
 ix=max(range(len(scores[-1])),key=lambda j:scores[-1][j][0]);assert scores[-1][ix][0]>0
 for i in range(len(vv)-1,-1,-1):
  vv[i]['selected']=vv[i]['candidates'][ix];vv[i]['selected_rank']=ix;ix=scores[i][ix][1]
  vv[i]['candidates']=vv[i]['candidates'][:3]
 results.append({'D_volume':v,'Q_volume':105 if v==12 else 106,'anchors':anchors,'rows':vv,'counts':dict(collections.Counter(z['selected']['marker'] for z in vv))})
 print('selected',len(vv),results[-1]['counts'], 'strong>=.8',sum(z['selected']['score']>=.8 for z in vv),flush=True)
 cache.clear()
res={'status':'open; approximate candidate locations only','sources':{str(x.name):sha(x) for x in [src/'012-tagged.txt',src/'013-tagged.txt',*qfiles,inv,roman]},'method':'Compare pinned Derge four-clause fingerprints and approximate Tibetan romanization to OCR token windows; candidate anchors derive from strong unique near-linear marker matches, then local monotonic locator path. This can force false order and misidentify repeated cues. The special condensed marker and post-ending editorial summary are separate from regular mdor na. All candidates require direct comparison.','volumes':results}
out.write_text(json.dumps(res,ensure_ascii=False,separators=(',',':'))+'\n')
