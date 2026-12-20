"""Inspect pinned DPD SQLite release before implementing exact-form import.
No dictionary entries are published or modified.
"""
import sqlite3,sys,pathlib,json
db=sqlite3.connect(pathlib.Path(sys.argv[1]).resolve().as_uri()+'?mode=ro',uri=True)
tables=[r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
out={}
for name in tables:
 q='"'+name.replace('"','""')+'"'
 out[name]=[dict(name=r[1],type=r[2]) for r in db.execute('PRAGMA table_info('+q+')')]
print(json.dumps(out,ensure_ascii=False,indent=2))
