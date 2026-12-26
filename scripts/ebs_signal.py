"""One draft PR as a bounded wake-up channel. Only trusted main code runs."""
import re
import base64, json, os, subprocess, time, tempfile
from pathlib import Path
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
import community_intake as intake
import research_work as work

REPO = 'earlybuddhismstudies/earlybuddhismstudies.github.io'
BRANCH = 'automation/ebs-work-signal'
FILE = 'contents/_automation/ebs-work-signal.json'
SLOTS = {'community':(7,13,19),'concept':(9,14,19)}


def api(path,*args):
    return json.loads(subprocess.check_output(['gh','api','repos/'+REPO+'/'+path,*args]))


def concept_key(queue,state,mini,now,packet=None):
    if mini['revision']!=queue['revision'] or mini['comparison']!='compared':
        raise ValueError('Mismatched or incomplete audit')
    result=work.report(queue,state,expected_queue_revision=queue['revision'],
                       study='concept/sanna',category='register',now=now)
    item=result.get('next')
    if not item:
        if result.get('outcome') in ('no_matching_queue_items','no_queue_items'):
            return None
        raise ValueError('No valid work report')
    if item['operation']=='wait':
        return None
    if item['operation'] not in ('claim','revalidate','review-queue','resolve-blocker','locate-task'):
        raise ValueError('Unknown state')
    if packet is not None:
        packet.update({k:item.get(k) for k in ('task_key','snapshot_id','dependency_hash','operation')})
        packet.update(bilara=queue['bilara'],sc_data=queue['sc_data'])
    saved=state['tasks'].get(item['task_key'],{})
    # A lease renewal alone is not research progress.
    progress={k:saved.get(k) for k in ('next_step','last_verified','blockers','completion','unreviewed_notes')}
    return work.digest([item['task_key'],item.get('dependency_hash'),item['operation'],progress])


def community_key(report):
    if not report['scan']['complete'] or report['decision'] not in ('review','nothing_new'):
        raise ValueError('Community precheck blocked')
    pending=sorted((r['number'],r['fingerprint']) for r in report['issues'] if r['status']=='pending')
    if bool(pending)!=(report['decision']=='review'):
        raise ValueError('Inconsistent intake result')
    return work.digest(pending) if pending else None


def checked_input(data,revision):
    """Selection only. Claims and edits still require the full, fresh work checks."""
    scope=dict(study='concept/sanna',category='register')
    if type(data.get('schema_version')) is not int or data['schema_version']!=1 or data.get('scope')!=scope:
        raise ValueError('Wrong signal projection')
    queue,mini=data['queue'],data['stats']
    work.validate_queue(queue)
    if (queue['revision']!=revision or mini['revision']!=revision or
            queue['comparison']!='compared' or mini['comparison']!='compared' or
            data['projection_digest']!=work.digest(queue) or
            type(data['matching_rows']) is not int or data['matching_rows']!=queue['total'] or
            type(mini['tasks']) is not int or mini['tasks']<queue['total'] or
            any(r[k]!=v for r in queue['queue'] for k,v in scope.items())):
        raise ValueError('Incomplete or mixed signal projection')
    return queue,mini


def concept(rev,now,packet):
    push=os.environ['GITHUB_EVENT_NAME']=='push'
    query='actions/workflows/concept-quality.yml/runs?branch=main&per_page=20'
    if push:
        query+='&head_sha='+rev
    run=None
    for attempt in range(32):
        runs=api(query)['workflow_runs']
        run=next((r for r in runs if r['event'] in ('push','workflow_dispatch') and
                  (not push or r['head_sha']==rev)),None)
        if run and run['status']=='completed':
            break
        time.sleep(15)
    if not run or run['status']!='completed' or run['conclusion']!='success':
        raise ValueError('Latest quality audit is not ready')
    print('Audit revision',run['head_sha'],flush=True)
    work.compatible_revision(run['head_sha'],rev)
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['gh','run','download',str(run['id']),'--repo',REPO,
                        '-n','signal-input-sanna','-D',tmp],check=True)
        queue,mini=checked_input(work.read_json(Path(tmp)/'input.json'),run['head_sha'])
        print('Validated register selection',queue['total'],'of',mini['tasks'],flush=True)
        packet.update(audit=run['id'],revision=run['head_sha'])
        return concept_key(queue,work.read_json(Path('scripts/research-work.json')),mini,now,packet)


def community(rev,now,packet):
    report=intake.build_report(intake.GitHubSource(os.environ['GH_TOKEN']),rev,intake.LEDGER)
    checked=intake.validate_report(report,rev)
    key=community_key(checked)
    numbers=sorted(r['number'] for r in checked['issues'] if r['status']=='pending')
    packet.update(count=len(numbers),pending=numbers[:50],truncated=len(numbers)>50)
    return key


def receipt_count():
    # Count distinct claim files only. Missing history is unknown, never zero.
    branch='refs/remotes/origin/automation/ebs-work-receipts'
    result=subprocess.run(['git','ls-tree','-r','--name-only',branch,'--','_automation/receipts/'],
                          capture_output=True,text=True)
    if result.returncode:
        return None
    return sum(bool(re.fullmatch(r'_automation/receipts/[a-f0-9]{40}\.json',p))
               for p in result.stdout.splitlines())


def plan(old,candidates,local,operation=None):
    day=local.date().isoformat()
    recent=old.get('recent',{})
    history={k:v for k,v in recent.items() if k in SLOTS}
    send=[]
    for kind,key in sorted(candidates.items()):
        last=history.get(kind,{})
        slot=f'{day}-{local.hour}'
        if not key or last.get('slot')==slot:
            continue
        if key==last.get('key') and last.get('day')==day:
            continue
        if (kind=='concept' and key==last.get('key') and
                operation in ('resolve-blocker','review-queue','locate-task')):
            age=(local.date()-datetime.strptime(last['day'],'%Y-%m-%d').date()).days
            if 0<=age<3:
                continue
        history[kind]=dict(key=key,day=day,slot=slot)
        send.append(kind)
    return send,history


def package(rev,run,now,send,recent,packets):
    # Small routing hints only. Never transfer visitor text or research instructions.
    return dict(version=1,mode='work',kinds=send,source=rev,run=run,
                sent=now.isoformat(),recent=recent,
                packets={kind:packets[kind] for kind in send})


def verify_delivery(pr,head,data,run,log,now,claimed=False):
    """Pure check for a receiver with fresh independent GitHub API responses."""
    if (claimed or pr['number']!=6 or pr['state']!='open' or pr['draft'] is not True
            or pr['base']['ref']!='main' or pr['base']['repo']['full_name']!=REPO
            or pr['head']['ref']!=BRANCH or pr['head']['repo']['full_name']!=REPO
            or not re.fullmatch('[a-f0-9]{40}',head) or pr['head']['sha']!=head):
        return []
    if type(data.get('version')) is not int or data['version']!=1 or data.get('mode')!='work':
        return []
    sent=datetime.fromisoformat(data['sent'])
    age=(now-sent).total_seconds()
    if not 0<=age<=5400:
        return []
    kinds=data['kinds']
    if (not isinstance(kinds,list) or not kinds or not set(kinds)<=set(SLOTS)
            or len(set(kinds))!=len(kinds) or set(data['packets'])!=set(kinds)):
        raise ValueError('Invalid work packet')
    if (run['repository']['full_name']!=REPO or run['head_repository']['full_name']!=REPO
            or run['event']!='schedule' or run['head_branch']!='main'
            or run['path']!='.github/workflows/ebs-work-signal.yml'
            or run['status']!='completed' or run['run_attempt']!=1
            or run['conclusion'] not in ('success','failure')
            or str(run['id'])!=data['run'] or run['head_sha']!=data['source']
            or not re.fullmatch('[a-f0-9]{40}',data['source'])
            or not datetime.fromisoformat(run['run_started_at'].replace('Z','+00:00'))<=sent<=
                   datetime.fromisoformat(run['updated_at'].replace('Z','+00:00'))):
        raise ValueError('Untrusted run')
    # One kind can fail after the other was sent. Require both exact receipt lines.
    lines=[re.sub(r'^\d{4}-\d\d-\d\dT[0-9:.]+Z ', '',line) for line in log.splitlines()]
    marks=[line for line in lines if line.startswith(('Sent ','Packet '))]
    if marks!=['Packet '+work.digest(data),'Sent '+head]:
        raise ValueError('Missing or conflicting receipt')
    return kinds


def transmit(data,blob,request,emit):
    """Use the same serialization and receipt format for rehearsal and dispatch."""
    if not re.fullmatch('[a-f0-9]{40}',blob):
        raise ValueError('Missing expected signal blob')
    wire=(json.dumps(data,sort_keys=True)+'\n').encode()
    emit('Packet '+work.digest(data),flush=True)
    result=request(FILE,'--method','PUT','-f','branch='+BRANCH,'-f','sha='+blob,
                   '-f','message=EBS signal '+data['run'],'-f','content='+base64.b64encode(wire).decode())
    head=result['commit']['sha']
    if not re.fullmatch('[a-f0-9]{40}',head):
        raise ValueError('Invalid returned commit')
    emit('Sent '+head,flush=True)


def rehearse(data,pr,now):
    """Exercise a hypothetical delivery in memory. Never call GitHub or issue a claim."""
    blob='1'*40
    head='2'*40
    received=[]
    lines=[]

    def capture(path,*args):
        if (path!=FILE or args[:-1]!=('--method','PUT','-f','branch='+BRANCH,'-f',
                'sha='+blob,'-f','message=EBS signal '+data['run'],'-f')
                or not args[-1].startswith('content=')):
            raise ValueError('Unexpected rehearsal request')
        received.append(base64.b64decode(args[-1][8:],validate=True))
        return {'commit':{'sha':head}}

    stamp=now.isoformat().replace('+00:00','Z')
    transmit(data,blob,capture,lambda line,flush: lines.append(stamp+' '+line))
    wire,=received
    decoded=json.loads(wire)
    sample=dict(pr,head=dict(pr['head'],sha=head))
    repo=dict(full_name=REPO)
    run=dict(id=int(data['run']),event='schedule',path='.github/workflows/ebs-work-signal.yml',
             repository=repo,head_repository=repo,head_branch='main',head_sha=data['source'],
             run_started_at=stamp,updated_at=stamp,run_attempt=1,status='completed',conclusion='success')
    args=sample,head,decoded,run,'\n'.join(lines),now
    if (decoded!=data or verify_delivery(*args)!=data['kinds'] or verify_delivery(*args,claimed=True)
            or verify_delivery(sample,'3'*40,*args[2:])):
        raise ValueError('Delivery rehearsal failed')
    print('Rehearsal passed (in memory only):',','.join(data['kinds']),len(wire),'bytes')


def main():
    rev=os.environ['GITHUB_SHA']
    now=datetime.now(timezone.utc)
    local=now.astimezone(ZoneInfo('Europe/Stockholm'))
    live=os.environ['GITHUB_EVENT_NAME']=='schedule' and os.environ.get('SIGNAL_ENABLED')=='true'
    selected=[kind for kind,hours in SLOTS.items() if not live or local.hour in hours]
    if not selected:
        print('Outside local slots')
        return
    pr=api('pulls/6')
    if (pr['head']['ref']!=BRANCH or pr['head']['repo']['full_name']!=REPO or
            pr['state']!='open' or not pr['draft'] or pr['base']['ref']!='main'):
        raise ValueError('Signal draft unavailable')
    original=api(FILE+'?ref='+pr['head']['sha'])
    old=json.loads(base64.b64decode(original['content']))
    if old.get('version')!=1 or old.get('mode') not in ('probe','work'):
        raise ValueError('Unexpected signal format')
    candidates={}
    packets={kind:{} for kind in selected}
    failed=[]
    for kind in selected:
        try:
            candidates[kind]={'community':community,'concept':concept}[kind](rev,now,packets[kind])
            print(kind,'pending' if candidates[kind] else 'no eligible work')
        except Exception as exc:
            print(kind,'check blocked',type(exc).__name__)
            if isinstance(exc,work.WorkError):
                print('Work guard',str(exc)[:180])
            failed.append(kind)
    send,recent=plan(old,candidates,local,packets.get('concept',{}).get('operation'))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        receipts=receipt_count()
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print('### EBS delivery budget',file=f)
            print('Distinct claim files at checkout:',receipts if receipts is not None else 'unknown',file=f)
            print('Eligible parts:',sum(bool(k) for k in candidates.values()),
                  '· planned wake-ups:',int(live and bool(send)),'· blocked parts:',len(failed),file=f)
    print('live' if live else 'dry run',send)
    if not live:
        # Exercise pending kinds even if the current slot already sent them.
        eligible=[kind for kind in sorted(candidates) if candidates[kind]]
        if eligible:
            sample=package(rev,os.environ['GITHUB_RUN_ID'],now,eligible,recent,packets)
            rehearse(sample,pr,now)
    if live and send:
        checks=api('actions/workflows/ebs-work-signal.yml/runs?branch=main&event=push&per_page=1')['workflow_runs']
        if not checks or checks[0]['conclusion']!='success':
            raise ValueError('Latest dispatch dry run must pass')
        if api('commits/main')['sha']!=rev or api('pulls/6')['head']['sha']!=pr['head']['sha']:
            raise ValueError('Refresh main and draft before sending')
        data=package(rev,os.environ['GITHUB_RUN_ID'],now,send,recent,packets)
        transmit(data,original['sha'],api,print)
    if failed:
        raise ValueError('Blocked precheck for '+','.join(failed))


if __name__=='__main__':
    main()
