#!/usr/bin/env python3
"""Extract only relevant existing instruction sections for a bounded task.

This is a lossless selector, not a rewrite of project policy. It keeps the
original headings and text and always includes the mandatory source/evidence
sections. Unknown scopes produce the common sections plus a visible warning.
"""
from __future__ import annotations

import argparse
from pathlib import Path


COMMON = ("EBS-first source retrieval", "Evidence and interpretation", "Resuming and coordinating research")
SCOPES = {
    "concept": ("Concept article presentation standard", "Mandatory concept corpus coverage", "Mandatory definition synthesis", "Final editorial review of concept studies"),
    "textual": ("Discourse-centred research", "Textual Studies"),
    "thematic": ("Analytical figures", "Visual exposition of discourse content"),
    "page": ("Automatic creation of study pages", "Site-wide editorial design standard"),
    "pali": ("Pāli Language Studies development roadmap", "Pāli Studies interface"),
}


def sections(text: str) -> list[tuple[str, str]]:
    lines = text.splitlines()
    found: list[tuple[str, str]] = []
    start = None
    title = ""
    for i, line in enumerate(lines + ["# END"]):
        if line.startswith("## "):
            if start is not None:
                found.append((title, "\n".join(lines[start:i]).strip()))
            title = line[3:].strip()
            start = i
    return found


def select(paths: list[Path], scope: str | None) -> tuple[str, list[str]]:
    wanted = list(COMMON) + list(SCOPES.get(scope or "", ()))
    blocks: list[str] = []
    sources: list[str] = []
    for path in paths:
        if not path.exists() or not path.is_file():
            continue
        content = path.read_text(encoding="utf-8")
        for title, body in sections(content):
            if any(key.lower() in title.lower() for key in wanted):
                blocks.append(body)
                sources.append(str(path) + " · " + title)
    if not blocks:
        blocks.append("## Instruction routing warning\n\nNo matching instruction sections were found. Read the complete current project instructions before proceeding.")
    return "\n\n".join(blocks), sources


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--repo", default=".")
    p.add_argument("--scope", choices=sorted(SCOPES))
    p.add_argument("--out", default="research-orchestrator/instructions.md")
    args = p.parse_args()
    body, sources = select([Path(args.repo) / "AGENTS.md", Path(args.repo) / "_maintainers/project-handbook.md"], args.scope)
    header = "# Bounded EBS instructions\n\nSelected losslessly for scope: **%s**.\n\nSources:\n%s\n\n" % (args.scope or "general", "\n".join("- " + s for s in sources))
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(header + body + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
