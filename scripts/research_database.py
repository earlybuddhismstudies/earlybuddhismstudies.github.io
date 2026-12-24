"""Build a same-revision EBS passage concordance, or look up one precise Bilara ID."""
import json
import os
from pathlib import Path
import shutil
import sqlite3
import sys
from urllib.parse import urlsplit, unquote


def reference(url):
    u = urlsplit(url)
    parts = u.path.strip('/').split('/')
    if (u.hostname == 'suttacentral.net' and u.fragment and
            parts[1:] in ([], ['pli', 'ms'])):
        return unquote(parts[0]) + ':' + unquote(u.fragment)


def rows(path):
    with path.open(encoding='utf8') as stream:
        for line in stream:
            yield json.loads(line)


def pins(a, b):
    left = (a['revision'], a['corpus']['commit'], a['relationships']['commit'])
    right = (b['revision'], b['corpus']['commit'], b['relationships'])
    if not all(left) or left != right:
        raise ValueError('Different or missing EBS, Bilara or SC Data revision')
    return left


def schema(db):
    db.executescript("""
    PRAGMA foreign_keys=ON;
    CREATE TABLE editions(ebs TEXT,bilara TEXT,sc_data TEXT);
    CREATE TABLE studies(study TEXT PRIMARY KEY,article TEXT,review TEXT);
    CREATE TABLE passages(ref TEXT PRIMARY KEY,original TEXT NOT NULL,url TEXT);
    CREATE TABLE uses(study TEXT REFERENCES studies,ref TEXT REFERENCES passages,
        role TEXT,linked INTEGER,forms TEXT,PRIMARY KEY(study,ref));
    CREATE INDEX by_ref ON uses(ref);
    CREATE TABLE notes(id INTEGER PRIMARY KEY,study TEXT REFERENCES studies,
        page TEXT,anchor TEXT,section TEXT,position TEXT,body TEXT,links TEXT,UNIQUE(study,id));
    CREATE TABLE citations(study TEXT,ref TEXT,note INTEGER,basis TEXT,
        FOREIGN KEY(study,ref) REFERENCES uses(study,ref),
        FOREIGN KEY(study,note) REFERENCES notes(study,id),
        PRIMARY KEY(ref,note,basis));
    CREATE TABLE parallels(study TEXT REFERENCES studies,base TEXT,witness TEXT,
        stage TEXT,record TEXT);
    CREATE TABLE recheck(study TEXT REFERENCES studies,ref TEXT,anchor TEXT,bilara TEXT);
    CREATE INDEX by_pair ON parallels(base,witness);
    CREATE VIEW shared_passages AS SELECT ref,count(*) AS studies,
        count(distinct substr(study,1,instr(study,'/')-1)) AS kinds
        FROM uses WHERE study NOT LIKE 'atlas/%' GROUP BY ref HAVING kinds>1;
    CREATE VIEW passage_notes AS SELECT c.ref,c.basis,n.* FROM citations c JOIN notes n ON n.id=c.note;
    """)


def passage(db, row):
    ref = row['ref']
    if reference(row['url']) != ref:
        raise ValueError('Invalid source URL for '+ref)
    db.execute('INSERT OR IGNORE INTO passages VALUES(?,?,?)',(ref,row['original'],row['url']))
    if db.execute('SELECT original FROM passages WHERE ref=?',(ref,)).fetchone()[0] != row['original']:
        raise ValueError('Conflicting original for '+ref)


def index_study(db, folder, study, article, edition):
    review = json.loads((folder/'review.json').read_text())
    db.execute('INSERT INTO studies VALUES(?,?,?)',(study,article,json.dumps(review,ensure_ascii=False)))
    concept = study.startswith('concept/')
    exact = set(review.get('exact_anchors', []))
    refs = set()
    for r in rows(folder/'pali.jsonl'):
        passage(db,r)
        ref = r['ref']
        refs.add(ref)
        role = 'base' if ref.split(':')[0] == review.get('primary') else 'citation'
        db.execute('INSERT INTO uses VALUES(?,?,?,?,?)',
                   (study,ref,r.get('category',role),r.get('linked',ref in exact),
                    json.dumps(r.get('forms',[]),ensure_ascii=False)))
    blocks = (json.loads((folder/'findings.json').read_text()) if concept
              else rows(folder/'editorial.jsonl'))
    anchors = {}
    for block in blocks:
        anchor = block.get('anchor') if concept else block.get('id')
        links = block.get('links',[])
        note = db.execute('INSERT INTO notes(study,page,anchor,section,position,body,links) VALUES(?,?,?,?,?,?,?)',
                          (study,block.get('page',article),anchor,block.get('section'),
                           json.dumps(block.get('position')),block['text'],json.dumps(links))).lastrowid
        anchors.setdefault(anchor,[]).append(note)
        for ref in {reference(link) for link in links} & refs:
            db.execute("INSERT INTO citations VALUES(?,?,?,'block-link')",(study,ref,note))
    for pair in rows(folder/'parallels.jsonl'):
        db.execute('INSERT INTO parallels VALUES(?,?,?,?,?)',
                   (study,pair['base'],pair['witness'],pair.get('stage','catalogue'),
                    json.dumps(pair,ensure_ascii=False)))
        if pair.get('stage') == 'finding':
            evidence = pair['evidence']
            source = evidence['originals']
            ref = reference(source['pali'])
            ids = anchors.get(evidence['finding']['id'],[])
            if source['bilara'] != edition:
                db.execute('INSERT INTO recheck VALUES(?,?,?,?)',(study,ref,evidence['finding']['id'],source['bilara']))
                continue
            if ref not in refs or len(ids) != 1:
                raise ValueError(f'Unresolved finding {study} {ref}')
            db.execute("INSERT OR IGNORE INTO citations VALUES(?,?,?,'review-record')",(study,ref,ids[0]))


def build(db, concepts, articles):
    a,b = [json.loads((p/'index.json').read_text()) for p in (concepts,articles)]
    versions = pins(a,b)
    if os.getenv('GITHUB_SHA',versions[0]) != versions[0]:
        raise ValueError('Stale packet')
    schema(db)
    with db:
        db.execute('INSERT INTO editions VALUES(?,?,?)',versions)
        for slug in a['concepts']:
            index_study(db,concepts/slug,'concept/'+slug,f'study/{slug}/index.html',versions[1])
        for key,meta in b['studies'].items():
            index_study(db,articles/key,key,meta['article'],versions[1])
    if db.execute('PRAGMA foreign_key_check').fetchone() or db.execute('PRAGMA integrity_check').fetchall()!=[('ok',)]:
        raise ValueError('Invalid database')
    for name in ['studies','passages','uses','shared_passages','notes','citations','parallels','recheck']:
        print(name,db.execute('SELECT count(*) FROM '+name).fetchone()[0])


def lookup(db, ref):
    row = db.execute('SELECT original,url FROM passages WHERE ref=?',(ref,)).fetchone()
    if not row:
        raise SystemExit('Not indexed here. Check the source corpus.')
    print(ref,*row,sep='\n')
    print('Study scope and search hits')
    for item in db.execute('SELECT study,role,linked FROM uses WHERE ref=? ORDER BY study',(ref,)):
        print(*item[:2], 'linked' if item[2] else '')
    for item in db.execute('SELECT study,anchor,bilara FROM recheck WHERE ref=?',(ref,)):
        print('Other edition. Recheck before reuse.',*item)
    print('Direct links and review records. Read each block in context.')
    for item in db.execute('SELECT basis,page,anchor,position,body FROM passage_notes WHERE ref=? ORDER BY study,id,basis',(ref,)):
        print(*item)


if __name__ == '__main__':
    if len(sys.argv)==2:
        with sqlite3.connect(Path(__file__).with_name('research.sqlite').as_uri()+'?mode=ro',uri=True) as db:
            lookup(db,sys.argv[1])
    else:
        out = Path('research-database')
        out.mkdir(exist_ok=True)
        with sqlite3.connect(out/'new.sqlite') as db:
            build(db,Path('concept-briefs'),Path('study-briefs'))
        db.close()
        (out/'new.sqlite').replace(out/'research.sqlite')
        shutil.copyfile(__file__,out/'lookup.py')
        (out/'README.md').write_text("""# EBS passage concordance

Run python3 lookup.py an5.57:7.3 or open research.sqlite. See editions for EBS, Bilara and SC Data commits. Paths and HTML positions refer to that EBS revision.
uses records packet membership. Primary and secondary are search categories. Base means inclusion in the main discourse. Neither implies interpretation. shared_passages counts membership across study types, excluding the atlas.
passage_notes links a whole editorial block via its own precise source link or a concept review record. Check the surrounding article and original witnesses before reuse. Multiple bases may describe the same note. Other notes remain searchable by study only.
SELECT study,stage,record FROM parallels WHERE base='mn118';
recheck lists finding records citing another Bilara revision. Their review links are withheld pending comparison. Independent article links remain visible. Catalogue pairs are leads. Review stages apply only within their study. Other leads, context files and unresolved sources remain in the research packets. Absence here does not establish absence in the texts.
""")
