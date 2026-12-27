import json
import tempfile
import unittest
from pathlib import Path

import research_dossier


class ResearchDossierTests(unittest.TestCase):
    def test_build_is_compact_and_deterministic(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "work.json").write_text(json.dumps({
                "state_revision": "s1",
                "state_digest": "digest",
                "next": {"task_key": "concept/dhammavicaya/register", "study": "concept/dhammavicaya", "category": "register", "instruction": "Review only changed evidence."}
            }))
            (root / "queue.json").write_text(json.dumps({"revision": "q1"}))
            (root / "context.md").write_text("compact context")
            (root / "manifest.json").write_text(json.dumps({"manifest": {"selected_task": {"study": "concept/dhammavicaya", "category": "register"}}}))
            out = root / "out"
            args = type("Args", (), {
                "work": root / "work.json", "queue": root / "queue.json",
                "context": root / "context.md", "orchestrator": root / "manifest.json", "out": out
            })()
            research_dossier.build(args)
            dossier = json.loads((out / "dossier.json").read_text())
            self.assertEqual(dossier["study"], "concept/dhammavicaya")
            self.assertEqual(dossier["queue_revision"], "q1")
            self.assertIn("task_packets", dossier["pointers"])
            self.assertTrue(dossier["source_policy"]["local_first"])
            self.assertEqual(dossier["source_policy"]["external_search"], "blocked_until_local_gap")
            self.assertLess((out / "dossier.json").stat().st_size, 4000)
            first = (out / "dossier.json").read_text()
            research_dossier.build(args)
            self.assertEqual(first, (out / "dossier.json").read_text())


if __name__ == "__main__":
    unittest.main()
