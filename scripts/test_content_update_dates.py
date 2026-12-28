"""Regression cases for editorial content dates; no network or current clock."""
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import content_update_dates as dates

def document(body):
    return '<!doctype html><html><head><title>Study</title></head><body><main>'+body+'</main></body></html>'

class ContentDates(unittest.TestCase):
    def test_graphics_layout_and_chrome_do_not_change_signature(self):
        old = document('<nav>Old menu</nav><h1>Ethics</h1><p>Train <em>the mind</em>.</p><img src="a.webp" alt="Old drawing"><p class="ts-status">Updated 20 December 2026</p>')
        new = document('<nav>Different links</nav><div class="new-layout"><h1 style="color:red">ETHICS</h1><p>Train the <strong>mind</strong>!</p><img src="new.webp" alt="New drawing"><p data-ebs-research-note>AI-assisted</p><p class="ts-status">Updated 28 December 2026</p></div>')
        self.assertEqual(dates.reader_fingerprint(old), dates.reader_fingerprint(new))
        self.assertNotEqual(dates.reader_fingerprint(old), dates.reader_fingerprint(new.replace('Train the ', 'Do not train the ')))

    def test_folded_evidence_and_wrapping_preserved(self):
        old = document('<h1>Study</h1><p>One source. Another source.</p>')
        new = document('<h1>Study</h1><details class="ebs-research-detail"><summary>Explore full evidence</summary><p>One source.</p><p>Another source.</p></details>')
        self.assertEqual(dates.reader_fingerprint(old), dates.reader_fingerprint(new))

    def test_noncontent_pages_have_no_date(self):
        self.assertFalse(dates.public_path('owner-workspace.html'))
        self.assertFalse(dates.public_path('themes/vinaya/content/overview.html'))
        self.assertFalse(dates.reader_fingerprint('<meta http-equiv="refresh" content="0;url=/new/">'))
        self.assertEqual(dates.route_for('study/sila/index.html'), '/study/sila/')

    def test_dynamic_data_excludes_visual_revisions(self):
        old = json.dumps({'nodes':[{'label':'Mind','definition':'A','x':1,'color':'red'}]})
        new = json.dumps({'nodes':[{'label':'Mind','definition':'A','x':9,'color':'blue'}]})
        self.assertEqual(dates.data_fingerprint('assets/dhamma-knowledge-map.json',old),dates.data_fingerprint('assets/dhamma-knowledge-map.json',new))
        self.assertNotEqual(dates.data_fingerprint('assets/dhamma-knowledge-map.json',old),dates.data_fingerprint('assets/dhamma-knowledge-map.json',new.replace('"A"','"B"')))
        old='const anthology = {"entries":[{"title":"Speech","en":"Truth","image":"a.webp"}]}; const render=1;'
        new='const anthology = {"entries":[{"title":"Speech","en":"Truth","image":"b.webp"}]}; const render=2;'
        self.assertEqual(dates.data_fingerprint('assets/voices-of-awakening.js',old),dates.data_fingerprint('assets/voices-of-awakening.js',new))
        self.assertNotEqual(dates.data_fingerprint('assets/voices-of-awakening.js',old),dates.data_fingerprint('assets/voices-of-awakening.js',new.replace('Truth','Truthfulness')))

    def test_actual_history_initial_date_correction_and_content_update(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            def git(*args, stamp=None):
                env=None
                if stamp:
                    import os
                    env={**os.environ,'GIT_AUTHOR_DATE':stamp,'GIT_COMMITTER_DATE':stamp}
                return subprocess.check_output(['git','-C',tmp,*args],text=True,env=env,stderr=subprocess.DEVNULL).strip()
            def commit(message, stamp):
                git('add','-A')
                git('commit','-m',message,stamp=stamp)
                return git('rev-parse','HEAD')
            git('init','-q')
            git('config','user.name','EBS tests')
            git('config','user.email','ebs@test.invalid')
            p=root/'study.html'
            p.write_text(document('<h1>Study</h1><p>Train the mind.</p>'))
            first=commit('Create study','2026-12-20T13:00:00+01:00')
            with patch.object(dates,'ROOT',root):
                result=dates.generate(first)
                self.assertEqual(result,{'/study.html':'2026-12-20'})
                p.write_text(document('<h1>Study</h1><div class="layout"><p>Train the <em>mind</em>!</p></div>'))
                cosmetic=commit('Change graphics and line spacing','2026-12-21T13:00:00+01:00')
                self.assertEqual(dates.generate(cosmetic,first,result),result)
                p.write_text(document('<h1>Study</h1><p>Do not train the mind.</p>'))
                substantive=commit('Amend central claim','2026-12-22T23:45:00+00:00')
                revised=dates.generate(substantive,first,result)
                self.assertEqual(revised,{'/study.html':'2026-12-23'})
                p.write_text(document('<h1>Study</h1><p>Do not train the minds.</p>'))
                correction=commit('Correct a word\n\nEBS-Content-Date-Unchanged: study.html','2026-12-24T11:00:00+01:00')
                self.assertEqual(dates.generate(correction,substantive,revised),revised)
                self.assertEqual(dates.generate(correction),revised)
                p.unlink()
                removed=commit('Remove page','2026-12-25T11:00:00+01:00')
                self.assertEqual(dates.generate(removed,correction,revised),{})

if __name__ == '__main__':
    unittest.main()
