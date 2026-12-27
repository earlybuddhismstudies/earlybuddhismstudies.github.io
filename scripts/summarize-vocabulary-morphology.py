"""Produce a compact, actionable review queue from the read-only morphology register.

No lexical or contextual decisions are made here. Every row remains a candidate
linked to its Bilara occurrences and DPD lookup evidence.
Usage: python scripts/summarize-vocabulary-morphology.py morphology.json summary.json
"""
import json
import pathlib
import sys
from collections import Counter

source = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
forms = source.get("forms")
if not isinstance(forms, dict):
    raise ValueError("Morphology register has no forms mapping")

groups = {
    "no_analysis": [],
    "no_lookup_key": [],
    "lookup_without_headword": [],
    "multiple_headwords": [],
    "splits": [],
    "compound_construction": [],
    "grammar": [],
}
for surface, row in forms.items():
    if not isinstance(row, dict) or not isinstance(row.get("occurrences"), list):
        raise ValueError("Malformed morphology row: " + str(surface))
    labels = set(row.get("labels", []))
    record = {
        "surface_form": surface,
        "occurrences": len(row["occurrences"]),
        "occurrence_refs": row["occurrences"][:8],
        "candidates": row.get("candidates", []),
    }
    for label in groups:
        if label in labels:
            groups[label].append(record)

def order(rows):
    return sorted(rows, key=lambda row: (-row["occurrences"], row["surface_form"]))

summary = {
    "source": source.get("source", {}),
    "revision": source.get("revision"),
    "status": source.get("status", "Unreviewed candidates"),
    "scope": source.get("scope"),
    "totals": {
        "forms": len(forms),
        "occurrences": sum(len(row["occurrences"]) for row in forms.values()),
        "groups": {
            name: {"forms": len(rows),
                   "occurrences": sum(row["occurrences"] for row in rows)}
            for name, rows in groups.items()
        },
    },
    "review_queues": {
        name: order(rows)[:250] for name, rows in groups.items()
    },
    "method": (
        "Frequency-ranked review queues derived from exact DPD lookup candidates. "
        "Multiple headwords and deconstructor splits remain alternatives; neither "
        "is selected as the contextual analysis. No-analysis rows are not assigned "
        "invented meanings. Occurrence references retain Bilara segment and "
        "zero-based token offset."
    ),
    "attribution": source.get("attribution"),
}
pathlib.Path(sys.argv[2]).write_text(
    json.dumps(summary, ensure_ascii=False, separators=(",", ":")) + "\n",
    encoding="utf-8",
)
print(json.dumps(summary["totals"], ensure_ascii=False))
