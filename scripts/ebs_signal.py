"""One draft PR as a bounded wake-up channel. Only trusted main code runs."""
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


def concept_key(queue,state,mini,now):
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


def concept(rev,now):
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
        for artifact in ('research-queue','ai-work-minimizer'):
            subprocess.run(['gh','run','download',str(run['id']),'--repo',REPO,'-n',artifact,
                            '-D',str(Path(tmp)/artifact)],check=True)
        queue=work.read_json(Path(tmp)/'research-queue/index.json')
        mini=work.read_json(Path(tmp)/'ai-work-minimizer/stats.json')
        if queue['revision']!=run['head_sha']:
            raise ValueError('Mismatched queue')
        return concept_key(queue,work.read_json(Path('scripts/research-work.json')),mini,now)


def community(rev,now):
    report=intake.build_report(intake.GitHubSource(os.environ['GH_TOKEN']),rev,intake.LEDGER)
    return community_key(intake.validate_report(report,rev))


def plan(old,candidates,local):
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
        history[kind]=dict(key=key,day=day,slot=slot)
        send.append(kind)
    return send,history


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
    original=api(FILE+'?ref='+BRANCH)
    old=json.loads(base64.b64decode(original['content']))
    if old.get('version')!=1 or old.get('mode') not in ('probe','work'):
        raise ValueError('Unexpected signal format')
    candidates={}
    failed=[]
    for kind in selected:
        try:
            candidates[kind]={'community':community,'concept':concept}[kind](rev,now)
            print(kind,'pending' if candidates[kind] else 'no eligible work')
        except Exception as exc:
            print(kind,'check blocked',type(exc).__name__)
            if isinstance(exc,work.WorkError):
                print('Work guard',str(exc)[:180])
            failed.append(kind)
    send,recent=plan(old,candidates,local)
    print('live' if live else 'dry run',send)
    if live and send:
        checks=api('actions/workflows/ebs-work-signal.yml/runs?branch=main&event=push&per_page=1')['workflow_runs']
        if not checks or checks[0]['conclusion']!='success':
            raise ValueError('Latest dispatch dry run must pass')
        if api('commits/main')['sha']!=rev or api('pulls/6')['head']['sha']!=pr['head']['sha']:
            raise ValueError('Refresh main and draft before sending')
        data=dict(version=1,mode='work',kinds=send,source=rev,run=os.environ['GITHUB_RUN_ID'],
                  sent=now.isoformat(),recent=recent)
        content=base64.b64encode((json.dumps(data,sort_keys=True)+'\n').encode()).decode()
        result=api(FILE,'--method','PUT','-f','branch='+BRANCH,'-f','sha='+original['sha'],
                   '-f','message=EBS signal '+data['run'],'-f','content='+content)
        print('Sent',result['commit']['sha'])
    if failed:
        raise ValueError('Blocked precheck for '+','.join(failed))


if __name__=='__main__':
    main()
