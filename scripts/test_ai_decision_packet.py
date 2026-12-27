import json
import tempfile
import unittest
from pathlib import Path

import ai_decision_packet


class DecisionPacketTests(unittest.TestCase):
    def test_extracts_only_bounded_decisions(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "work.json").write_text(json.dumps({
                "state_digest": "d", "next": {"study": "concept/dhammavicaya", "question": "Check gap"}
            }))
            (root / "queue.json").write_text(json.dumps({"revision": "q"}))
            (root / "dossier.json").write_text(json.dumps({
                "research_mode": "targeted", "study": "concept/dhammavicaya",
                "dossier_id": "abc", "task": {"category": "register"}
            }))
            comparisons = root / "comparisons"
            comparisons.mkdir()
            (comparisons / "x.json").write_text(json.dumps({"unresolved": ["one", "two"]}))
            out = root / "out"
            args = type("Args", (), {
                "work": root / "work.json", "queue": root / "queue.json",
                "dossier": root / "dossier.json", "comparisons": comparisons,
                "propagation": None, "formulations": None, "packets": None, "out": out
            })()
            ai_decision_packet.build(args)
            packet = json.loads((out / "ai-decision-packet.json").read_text())
            self.assertEqual(packet["study"], "concept/dhammavicaya")
            self.assertGreaterEqual(packet["counts"]["decision_items"], 2)
            self.assertLess((out / "ai-decision-packet.json").stat().st_size, 8000)
            self.assertIn("Read only this packet first", packet["instruction"])
            self.assertEqual(packet["source_policy"]["external_search"], "blocked_until_local_gap")


if __name__ == "__main__":
    unittest.main()
