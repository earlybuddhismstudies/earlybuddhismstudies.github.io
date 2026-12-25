"""Read the pinned CBETA discourse on demand. No local cache or republication."""
from pathlib import Path
import json
import re
import sys
import tempfile
from urllib.request import urlopen
from cbeta_pilot import digest, iter_documents

PIN = '7a838f655fbcc8232caccf9c155857e658452779'
FILES = {'da':'T01n0001','ma':'T01n0026','sa':'T02n0099','sa-2':'T02n0100',
         'sa-3':'T02n0101','ea':'T02n0125'}


def path_for(code):
    if code not in FILES.values():
        raise ValueError('Unknown CBETA source')
    return 'T/'+code[:3]+'/'+code+'.xml'


def fetch(code,sha):
    url = 'https://raw.githubusercontent.com/cbeta-org/xml-p5/'+PIN+'/'+path_for(code)
    with urlopen(url,timeout=60) as response:
        raw = response.read()
    if digest(raw)!=sha:
        raise ValueError('Edition mismatch')
    return raw


def display(folder,uid,focus=None):
    info = json.loads((folder/'sources.json').read_text())
    if info['commit']!=PIN or uid not in info['lookup']:
        raise ValueError('Check revision or discourse identifier')
    sid = info['lookup'][uid]
    row = info['divisions'][sid]
    code = sid.split(':')[0]
    if uid not in row['members'] or row['source_id']!=sid:
        raise ValueError('Wrong discourse membership')
    record = info['files'][code]
    if record['path']!=path_for(code):
        raise ValueError('Wrong file')
    with tempfile.TemporaryDirectory() as name:
        target = Path(name)
        (target/(code+'.xml')).write_bytes(fetch(code,record['sha256']))
        (_,blocks), = iter_documents(target,{'records':[record]},{sid:row})
    print('CBETA · Taishō ·',PIN,record['path'],row['start'],row['end'])
    print('Source division:',', '.join(row['members']))
    if focus:
        i = [k for k,_ in blocks].index(focus)
        blocks = blocks[max(i-1,0):i+2]
    for key,text in blocks:
        print(key,text.replace('\ufffc','[XML barrier]'))


if __name__=='__main__':
    if len(sys.argv) not in (2,3):
        raise SystemExit('python3 agama_reader.py ma102 [block-id]')
    display(Path(__file__).resolve().parent,*sys.argv[1:])
