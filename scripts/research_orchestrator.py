#!/usr/bin/env python3
"""Build a bounded EBS work manifest from existing deterministic outputs.

This coordinator does not perform source review, call a model, or change research
state. It only selects already-recorded work and points the next worker to the
smallest relevant packet. Missing generated artifacts remain explicit limits.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any


def load_json(path: Path) -> tuple[Any, str]:
    if path.is_dir():
        return {"directory": str(path)}, hashlib.sha256(str(path).encode()).hexdigest()
    if not path.exists():
        return None, "missing"
    try:
        raw = path.read_bytes()
        if path.suffix == ".jsonl":
            return {"jsonl_records": sum(bool(line.strip()) for line in raw.splitlines())}, hashlib.sha256(raw).hexdigest()
        return json.loads(raw), hashlib.sha256(raw).hexdigest()
    except (OSError, ValueError):
        return None, "invalid"


def items_from_queue(queue: Any) -> list[dict[str, Any]]:
    if not isinstance(queue, dict):
        return []
    raw = queue.get("tasks", queue.get("items", []))
    if isinstance(raw, dict):
        raw = list(raw.values())
    return [x for x in raw if isinstance(x, dict)] if isinstance(raw, list) else []


def items_from_state(state: Any) -> list[dict[str, Any]]:
    if not isinstance(state, dict):
        return []
    raw = state.get("tasks", {})
    if isinstance(raw, dict):
        return [dict(v, task_key=k) for k, v in raw.items() if isinstance(v, dict)]
    return [x for x in raw if isinstance(x, dict)] if isinstance(raw, list) else []


def matches(item: dict[str, Any], study: str | None, category: str | None) -> bool:
    if study and item.get("study") != study:
        return False
    return not category or item.get("category") == category


def rank(item: dict[str, Any]) -> tuple[int, str]:
    status = str(item.get("status", ""))
    return (0 if status in {"in_progress", "ready"} else 1 if status in {"paused", "open"} else 2, str(item.get("task_key", "")))


def build(args: argparse.Namespace) -> dict[str, Any]:
    root = Path(args.repo)
    paths = {"queue": Path(args.queue), "state": Path(args.state), "memory": Path(args.memory), "requests": Path(args.requests)}
    loaded: dict[str, Any] = {}
    fingerprints: dict[str, str] = {}
    for name, path in paths.items():
        loaded[name], fingerprints[name] = load_json(root / path)

    queue_items = items_from_queue(loaded["queue"])
    state_items = items_from_state(loaded["state"])
    state_by_key = {x.get("task_key"): x for x in state_items if x.get("task_key")}
    candidates: list[dict[str, Any]] = []
    for item in queue_items + state_items:
        merged = dict(item)
        key = merged.get("task_key")
        if key in state_by_key:
            merged.update({k: v for k, v in state_by_key[key].items() if v is not None})
        if key and all(x.get("task_key") != key for x in candidates):
            candidates.append(merged)
    candidates = [x for x in candidates if matches(x, args.study, args.category)]
    candidates.sort(key=rank)

    selected = next((x for x in candidates if str(x.get("status", "")) not in {"blocked", "completed"}), None)
    if selected:
        action = selected.get("next_step") or selected.get("action") or "Read the selected task packet"
        decision = "human_or_ai_review_required"
    elif candidates:
        action = "No selectable task; inspect blockers or explicit user scope."
        decision = "no_selectable_task"
    else:
        action = "No matching task was found in the supplied deterministic artifacts."
        decision = "no_matching_task"

    missing = [name for name, value in loaded.items() if value is None and name in {"queue", "memory"}]
    packet = {
        "schema_version": 1,
        "decision": decision,
        "selected_task": ({key: selected.get(key) for key in ("task_key", "study", "category", "status", "action", "next_step", "snapshot_id", "dependency_hash")} if selected else None),
        "candidate_count": len(candidates),
        "action": action,
        "scope": {"study": args.study, "category": args.category},
        "sources": {name: {"path": str(path), "status": fingerprints[name]} for name, path in paths.items()},
        "limits": [
            "This manifest does not verify a source, interpret a passage, close a task, or publish a study.",
            *[f"{name} artifact unavailable or invalid" for name in missing],
        ],
    }
    return {"schema_version": 1, "manifest": packet, "fingerprints": fingerprints,
            "reuse": {"research_memory": loaded["memory"] is not None, "research_work": loaded["state"] is not None,
                      "queue": loaded["queue"] is not None, "page_requests": loaded["requests"] is not None}}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo", default=".")
    parser.add_argument("--queue", default="research-queue/index.json")
    parser.add_argument("--state", default="scripts/research-work.json")
    parser.add_argument("--memory", default="_research-memory/events.jsonl")
    parser.add_argument("--requests", default="_page_requests")
    parser.add_argument("--out", default="research-orchestrator")
    parser.add_argument("--study")
    parser.add_argument("--category")
    args = parser.parse_args()
    result = build(args)
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    (out / "manifest.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    m = result["manifest"]
    lines = ["# EBS research orchestrator", "", f"Decision: **{m['decision']}**", "", f"Next action: {m['action']}",
             "", "This is a deterministic routing packet. It contains no new interpretation.", "", "## Reused components", ""]
    lines += [f"- {name}: {'available' if used else 'not available'}" for name, used in result["reuse"].items()]
    if m["limits"]:
        lines += ["", "## Limits", ""] + [f"- {x}" for x in m["limits"]]
    (out / "start.md").write_text("\n".join(lines) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
