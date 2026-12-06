# ecclespark.info

[![Site](https://github.com/jloosli/ecclespark-info/actions/workflows/site.yml/badge.svg)](https://github.com/jloosli/ecclespark-info/actions/workflows/site.yml)

A public page with the link to the weekly Meeting's Broadcast and any Announcements, kept up to date by a few Editors in an admin UI. It is an [EmDash](https://docs.emdashcms.com/) (Astro) site on Cloudflare Workers (D1, R2, KV), served at https://ecclespark.info. Why: [ADR-0001](docs/adr/0001-emdash-on-cloudflare-workers.md).

## Where things are

| Path | What it is |
| --- | --- |
| [`site/`](site/) | The site: code, schema seed, tests, `wrangler.jsonc`. Start with [`site/README.md`](site/README.md). |
| [`docs/runbook.md`](docs/runbook.md) | The Owner's runbook: deploys, rollback of a bad deploy, lockout recovery. |
| [`docs/editor-guide.md`](docs/editor-guide.md) | How Editors add Broadcasts and Announcements. |
| [`GLOSSARY.md`](GLOSSARY.md) | The words used everywhere (Meeting, Broadcast, Announcement, Editor, Owner). |
| [`docs/adr/`](docs/adr/) | Architecture decisions. |

## Local development

```sh
cd site
npm ci
npm run dev        # astro dev on http://localhost:4321
npm run verify     # astro check + Vitest + astro build
npm run test:smoke # Playwright smoke test on a throwaway database
```

## Deployment

The `Site` workflow (`.github/workflows/site.yml`) runs `test` on every pull request. Every push to `main` that touches `site/` deploys with `wrangler deploy` once `test` passes; pull requests never deploy. It needs the GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

Dependabot updates `site/` and the GitHub Actions weekly. Patch and minor updates merge on their own once CI passes, except EmDash and Astro, which wait for the Owner (`.github/workflows/dependabot-auto-merge.yml`).
