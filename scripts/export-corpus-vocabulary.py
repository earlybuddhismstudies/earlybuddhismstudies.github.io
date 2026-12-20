"""Export deterministic vocabulary frequency inventory from shared corpus index.
Usage: python scripts/export-corpus-vocabulary.py INDEX.sqlite > vocabulary.tsv
Surface forms only; no inferred lemma, grammar or meaning.
"""
import sqlite3,pathlib,sys,csv
db=sqlite3.connect(pathlib.Path(sys.argv[1]).resolve().as_uri()+'?mode=ro',uri=True)
w=csv.writer(sys.stdout,delimiter='\t',lineterminator='\n')
w.writerow(['surface_form','occurrences','segments','source_files'])
for row in db.execute("""SELECT t.token,sum(t.count),count(*),count(DISTINCT s.file)
FROM tokens t JOIN segments s ON s.id=t.segment_id
WHERE s.scope='core' AND s.heading=0
GROUP BY t.token ORDER BY sum(t.count) DESC,t.token"""): w.writerow(row)
db.close()
