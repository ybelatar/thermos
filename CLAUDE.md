# Claude Code Instructions — Kaoly Hackathon 2026

Follow all instructions in [`AGENTS.md`](./AGENTS.md) and load the 4 skills inside `.agents/skills/` (or copy them to `.claude/skills/` if needed):
- `.agents/skills/brevane-domain-primer/SKILL.md`
- `.agents/skills/brevane-data-explorer/SKILL.md`
- `.agents/skills/cloud-deploy-fast/SKILL.md`
- `.agents/skills/hackathon-demo-craft/SKILL.md`

Start by reading `data/SCHEMA.json`, skimming `data/context-en/`, and running `python3 examples/load_data.py`. Never ship localhost-only apps, hardcoded fake Brévane outputs, or dead buttons.

## Git attribution

Never add Claude/AI attribution to anything pushed to GitHub: no `Co-Authored-By: Claude ...` trailer in commit messages, no "Generated with Claude Code" line in pull request descriptions, and no AI mention in commit authorship.
