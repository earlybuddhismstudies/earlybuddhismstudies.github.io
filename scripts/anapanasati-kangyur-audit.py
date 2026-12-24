"""Reproducible Unicode discovery of possible breath-mindfulness in the Dergé Kangyur.
Output locations only; matches are not verified early discourses.
"""
import json,re,sys,subprocess
from pathlib import Path
from collections import Counter
root=Path(sys.argv[1])
# Normalize punctuation/spaces at line wraps, preserve syllable boundaries.
# Include དབུགས་རྔུབ / བརྔུབ and འབྱུང / ཕྱུང / འབྱིན, and short/long and body formula.
breath=r'དབུགས་?'
inhale=r'(?:རྔུབ|བརྔུབ|འཇུག|ནང་དུ་རྒྱུ)'
exhale=r'(?:འབྱུང|ཕྱུང|འབྱིན|ཕྱིར་འབྱུང)'
rules={'in-out':re.compile(breath+inhale+r'.{0,85}?'+breath+exhale),
       'out-in':re.compile(breath+exhale+r'.{0,85}?'+breath+inhale),
       'breath-mindfulness':re.compile(breath+r'.{0,45}?དྲན(?:་པ|་བཞིན)'),
       'mindful-breath':re.compile(r'དྲན(?:་པ|་བཞིན).{0,45}?'+breath),
       'whole-body-breath':re.compile(r'ལུས་(?:ཀྱི་)?ཐམས་ཅད.{0,80}?'+breath),
       'breath-length':re.compile(breath+r'.{0,55}?(?:རིང་པོ|ཐུང་ངུ)'),
       'count-breath':re.compile(breath+r'.{0,50}?(?:བགྲང|གྲངས)')}
files=list(sorted((root/'text').glob('*.txt'))); hits=[]; counts=Counter()
for file in files:
 lines=file.read_text(encoding='utf-8-sig').splitlines()
 prev='';prev_loc='';prev_num=0
 for i,l in enumerate(lines,1):
  loc=re.match(r'^\[(\d+[ab]\.\d+)\]',l)
  if not loc:continue
  content=re.sub(r'^\[[^]]+\]','',l)
  content=re.sub(r'[\s་༌།༎༏༐༑༔]+','་',content)
  local=prev+content; boundary=len(prev)
  codes=sorted(k for k,r in rules.items() if any(m.end()>boundary for m in r.finditer(local)))
  if codes:
   hits.append({'file':file.name,'loc':loc.group(1),'line':i,'previous':prev_loc,'previous_line':prev_num,'rules':codes});counts.update(codes)
  prev=content[-150:];prev_loc=loc.group(1);prev_num=i
rev=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
data={'revision':rev,'files':len(files),'candidate_rows':len(hits),'rules':dict(counts),'hits':hits}
Path(sys.argv[2]).write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
print(json.dumps({k:v for k,v in data.items() if k!='hits'},ensure_ascii=False))
for i in hits:
 print('KANGYUR',i['file'][:3],i['loc'],i['line'],','.join(i['rules']))
