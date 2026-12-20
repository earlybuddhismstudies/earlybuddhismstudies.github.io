"""Build browser-ready fallback shards from resolved DPD candidates; staging only."""
import json,pathlib,sys,unicodedata,collections
d=json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'));out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
groups=collections.defaultdict(dict)
for r in d['records']:
 if r['category']=='unresolved':continue
 k=unicodedata.normalize('NFC',r['surface_form'].lower().replace('ṁ','ṃ'))
 shard=f'{ord(k[0]):x}'
 assert k not in groups[shard]
 groups[shard][k]=r['entries']
for shard,rows in sorted(groups.items()):
 (out/(shard+'.json')).write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
(out/'DATA-LICENSE.txt').write_text('Digital Pāḷi Dictionary v0.4.20261124, Bodhirasa Bhikkhu and contributors. CC BY-NC-SA 4.0 https://creativecommons.org/licenses/by-nc-sa/4.0/ . Source https://github.com/digitalpalidictionary/dpd-db . Changes: selected corpus-matched entries, normalized surface keys, partitioned into JSON shards; meanings retained. No contextual interpretation implied.\n',encoding='utf-8')
print('Staged',sum(map(len,groups.values())),'forms in',len(groups),'shards')
