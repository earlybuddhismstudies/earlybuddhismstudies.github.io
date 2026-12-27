#!/usr/bin/env python3
"""Build a compact, deterministic research dossier for the next AI handoff."""
from __future__ import annotations
import argparse, hashlib, json
from pathlib import Path

def load(path: Path, default=None):
    if not path or not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))

def pick_task(status: dict) -> dict:
    for key in ("next", "selected", "work_item"):
        value = status.get(key)
        if isinstance(value, dict):
            return value
    return {k: status[k] for k in (
        "task_key", "study", "category", "priority", "action", "packet",
        "question", "instruction", "effective_status", "operation"
    ) if k in status}

def digest(parts):
    h = hashlib.sha256()
    for part in parts:
        h.update(part.encode("utf-8"))
        h.update(b"\0")
    return h.hexdigest()

def build(args):
    status = load(args.work, {})
    queue = load(args.queue, {})
    orchestrator = load(args.orchestrator, {})
    task = pick_task(status)
    context_start = args.context.read_text(encoding="utf-8").strip() if args.context and args.context.exists() else ""
    manifest = orchestrator.get("manifest", orchestrator)
    selected = manifest.get("selected_task") if isinstance(manifest, dict) else None
    identity = digest([
        str(queue.get("revision", "")),
        str(status.get("state_digest", "")),
        str(task.get("task_key", "")),
        context_start[:4000],
    ])
    study = task.get("study")
    category = task.get("category")
    if isinstance(selected, dict):
        study = study or selected.get("study")
        category = category or selected.get("category")
    dossier = {
        "schema_version": 1,
        "research_mode": getattr(args, "mode", "targeted"),
        "dossier_id": identity[:16],
        "study": study,
        "category": category,
        "task": task,
        "queue_revision": queue.get("revision"),
        "state_revision": status.get("state_revision"),
        "state_digest": status.get("state_digest"),
        "selected_task": selected,
        "pointers": {
            "work_status": "research-work/status.json",
            "next_step": "research-work/next.json",
            "context_start": "research-context/start.md",
            "orchestrator_manifest": "research-orchestrator/manifest.json",
            "task_packets": "task-packets/",
            "research_database": "research-database/",
            "definition_comparisons": "definition-comparisons/",
        },
        "rule": "Open only the pointer needed for the current decision; do not reread complete context by default.",
        "source_policy": {
            "local_first": True,
            "external_search": "blocked_until_local_gap",
            "required_before_external": "Run the EBS gateway/index and record the exact missing witness or unavailable text.",
            "reuse_rule": "Persist any externally recovered source ID and location in the gap/source registry so it is not searched again."
        },
    }
    out = args.out
    out.mkdir(parents=True, exist_ok=True)
    (out / "dossier.json").write_text(json.dumps(dossier, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    lines = [
        "# Research dossier", "",
        "Compact continuation layer for one research handoff.",
        "It contains pointers and state, not duplicated source text.", "",
        f"- Mode: {dossier['research_mode']}",
        f"- Dossier: {dossier['dossier_id']}",
        f"- Study: {dossier.get('study') or 'not selected'}",
        f"- Category: {dossier.get('category') or 'not selected'}",
        f"- Queue revision: {dossier.get('queue_revision') or 'unknown'}",
        f"- State digest: {dossier.get('state_digest') or 'unknown'}", "",
        "## Next action", "",
        str(task.get("instruction") or task.get("question") or "Open dossier.json and choose the recorded next step."), "",
        "## Reading rule", "",
        "Open only the smallest pointed artifact needed for the current decision. Reuse recorded evidence and do not repeat a full-corpus reading unless the dossier marks a dependency as changed.", "",
    ]
    (out / "README.md").write_text("\n".join(lines), encoding="utf-8")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--work", type=Path, required=True)
    parser.add_argument("--queue", type=Path, required=True)
    parser.add_argument("--context", type=Path)
    parser.add_argument("--orchestrator", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--mode", choices=("targeted", "full"), default="targeted")
    args = parser.parse_args()
    args.mode = args.mode or "targeted"
    build(args)

if __name__ == "__main__":
    main()
