#!/usr/bin/env python3
"""Build a compact AI decision packet from existing deterministic artifacts.

This does not interpret sources. It extracts bounded unresolved decisions and
pointers so the model need not reread every generated artifact.
"""
from __future__ import annotations
import argparse, json
from pathlib import Path

KEYS = ("unresolved", "open", "gap", "missing", "counter", "blocker",
        "revalidation", "changed", "decision", "question", "follow_up",
        "follow-up", "uncited", "unreviewed")


def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError, TypeError):
        return None


def walk(value, path="", out=None, limit=40):
    out = out if out is not None else []
    if len(out) >= limit:
        return out
    if isinstance(value, dict):
        for key, child in value.items():
            label = str(key).lower()
            child_path = f"{path}.{key}" if path else str(key)
            if any(token in label for token in KEYS):
                if isinstance(child, (str, int, float, bool)):
                    out.append({"path": child_path, "value": child})
                elif isinstance(child, list):
                    for item in child[:8]:
                        if isinstance(item, (str, int, float, bool)):
                            out.append({"path": child_path, "value": item})
            walk(child, child_path, out, limit)
    elif isinstance(value, list):
        for i, child in enumerate(value[:100]):
            walk(child, f"{path}[{i}]", out, limit)
    return out[:limit]


def first_json(root):
    if not root or not root.exists():
        return []
    files = sorted(root.rglob("*.json"))[:20]
    return [(str(p.relative_to(root)), load(p)) for p in files]


def build(args):
    status = load(args.work) or {}
    queue = load(args.queue) or {}
    dossier = load(args.dossier) or {}
    findings = []
    for label, value in (("work", status), ("queue", queue), ("dossier", dossier)):
        findings.extend({"origin": label, **item} for item in walk(value))
    for label, root in (("comparisons", args.comparisons),
                        ("propagation", args.propagation),
                        ("formulations", args.formulations),
                        ("packets", args.packets)):
        for name, value in first_json(root):
            if value is not None:
                findings.extend({"origin": f"{label}/{name}", **item}
                                for item in walk(value))
    unique = []
    seen = set()
    for item in findings:
        marker = (item["origin"], item["path"], str(item["value"]))
        if marker not in seen:
            seen.add(marker)
            unique.append(item)
    task = dossier.get("task") if isinstance(dossier.get("task"), dict) else {}
    packet = {
        "schema_version": 1,
        "mode": dossier.get("research_mode", "targeted"),
        "study": dossier.get("study") or task.get("study"),
        "category": dossier.get("category") or task.get("category"),
        "dossier_id": dossier.get("dossier_id"),
        "queue_revision": queue.get("revision") or dossier.get("queue_revision"),
        "state_digest": status.get("state_digest") or dossier.get("state_digest"),
        "selected_task": task,
        "decision_items": unique[:40],
        "counts": {"decision_items": min(len(unique), 40), "scanned_sources": len(findings)},
        "pointers": {
            "dossier": "research-dossier/dossier.json",
            "context": "research-context/start.md",
            "task_packets": "task-packets/",
            "comparisons": "definition-comparisons/",
            "propagation": "propagation-summary/",
            "formulations": "recurring-formulations/",
        },
        "source_policy": dossier.get("source_policy", {
            "local_first": True,
            "external_search": "blocked_until_local_gap",
            "required_before_external": "Run the EBS gateway/index and record the exact missing witness or unavailable text.",
            "reuse_rule": "Persist any externally recovered source ID and location in the gap/source registry."
        }),
        "instruction": "Read only this packet first. Open a pointed artifact only when a decision item requires source-level verification. Do not reread complete context by default.",
    }
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "ai-decision-packet.json").write_text(
        json.dumps(packet, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
        encoding="utf-8")
    lines = [
        "# AI decision packet", "",
        "This packet contains only bounded unresolved decisions extracted from existing EBS artifacts.",
        f"- Mode: {packet['mode']}",
        f"- Study: {packet.get('study') or 'not selected'}",
        f"- Decision items: {packet['counts']['decision_items']}",
        "", "## Reading rule", "",
        packet["instruction"], "",
    ]
    for item in packet["decision_items"][:12]:
        lines.append(f"- [{item['origin']}] {item['path']}: {item['value']}")
    (args.out / "README.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--work", type=Path, required=True)
    parser.add_argument("--queue", type=Path, required=True)
    parser.add_argument("--dossier", type=Path, required=True)
    parser.add_argument("--comparisons", type=Path)
    parser.add_argument("--propagation", type=Path)
    parser.add_argument("--formulations", type=Path)
    parser.add_argument("--packets", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    build(parser.parse_args())


if __name__ == "__main__":
    main()
