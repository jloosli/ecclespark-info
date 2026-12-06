# Coding standards

Read during review. Mechanical rules live in checks (`npm run verify`, the `Site` workflow), not here.

## Runbooks and wizards

`docs/runbook.md` and the wizard scripts in `site/scripts/` are run by a person, usually once, against live services. A wrong step surfaces halfway through a cutover.

- **Checked claims.** A step that predicts what a CLI or dashboard will do (a prompt it shows, a default, a page label, a precondition such as "R2 must be enabled first") was checked against `--help` output, the provider's docs (link them), or a dry run. A step nobody could check says *(unverified)* and what to do if it goes differently. Model: switch-over step 1, which names the error Wrangler gives when the A record still exists.
- **Re-runnable wizards.** Each wizard stage reads the current state before acting (`r2 bucket list` before `r2 bucket create`), so re-running after a failure skips finished stages.
- **Committed wizards.** A wizard for a procedure that can span sessions is committed under `site/scripts/` and linked from the runbook section it automates, so a failed run can be resumed from the repo.
- **Values a person copies.** When a step has the Owner paste an ID into another tool, it names the command or page that shows the bare value (`wrangler whoami`), not a file that may store it quoted.
