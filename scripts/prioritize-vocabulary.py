"""Measure achievable lookup coverage by adding highest-frequency missing forms.
Usage: python scripts/prioritize-vocabulary.py vocabulary-missing.tsv vocabulary-coverage.json
Upper bounds only: assumes every selected form receives a valid lookup.
"""
import csv,json,sys
rows=list(csv.DictReader(open(sys.argv[1],encoding='utf-8'),delimiter='\t'))
rows.sort(key=lambda r:(-int(r['occurrences']),r['surface_form']))
d=json.load(open(sys.argv[2],encoding='utf-8'))
total=d['total']['tokens']; covered=d['covered']['tokens']
out=[]
for n in (10,50,100,250,500,1000,2500,5000,10000):
 gain=sum(int(r['occurrences']) for r in rows[:n])
 out.append({'forms':min(n,len(rows)),'additional_tokens':gain,'potential_coverage':round((covered+gain)/total*100,3)})
with open('vocabulary-priorities.json','w',encoding='utf-8') as f:json.dump({'scenarios':out,'top_100':rows[:100]},f,ensure_ascii=False,indent=2)
print(json.dumps(out))
