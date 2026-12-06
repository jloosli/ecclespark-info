# AGENTS.md

The repo is one site: ecclespark.info, an EmDash (Astro) site on Cloudflare Workers, in `site/`. Everything about the code (commands, layout, rules) is in `site/AGENTS.md`. Deploys and recovery are in `docs/runbook.md`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `jloosli/ecclespark-info` (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Runbooks and wizards

Writing or changing `docs/runbook.md` or a wizard: follow `docs/CODING_STANDARDS.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
