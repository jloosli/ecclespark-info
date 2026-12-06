# ecclespark.info site (EmDash)

The EmDash (Astro) site on Cloudflare Workers that serves ecclespark.info (spec #304,
ADR-0001). Editors manage two collections in the admin at `/_emdash/admin`:
**Broadcasts** (title, start time, link) and **Announcements** (rich-text body, optional
"show until"). The schema comes from `seed/seed.json`, which EmDash applies once, on
the first request to an empty database.

**Never deploy against a fresh database without claiming the Admin role right after.**
EmDash's setup wizard is unprotected: whoever reaches the admin first on a fresh database
gets the Admin role. Deploys normally come from CI (the `Site` workflow).
The deploy, rollback, Firebase teardown and recovery steps are in
[`docs/runbook.md`](../docs/runbook.md).

## Commands (run from `site/`)

```sh
npm install
npx astro dev --ignore-lock   # local dev server on :4321 (foreground)
npm run check                 # astro check
npm test                      # Vitest
npm run build                 # astro build
```

Local setup without passkeys: open
`http://localhost:4321/_emdash/api/setup/dev-bypass?redirect=/_emdash/admin`.
Delete `.wrangler/` for a fresh local database.

## Sign-in

Passkeys, plus Google (`authProviders: [google()]` in `astro.config.mjs`). Google reads
two Worker secrets, set by the Owner with `wrangler secret put` in their own terminal:

- `EMDASH_OAUTH_GOOGLE_CLIENT_ID`
- `EMDASH_OAUTH_GOOGLE_CLIENT_SECRET`

The OAuth client's redirect URI is
`https://ecclespark.info/_emdash/api/auth/oauth/google/callback`. Passkeys and the
redirect are bound to `EMDASH_SITE_URL` (`https://ecclespark.info`, in `wrangler.jsonc`).

## Before the first deploy

`wrangler.jsonc` has `workers_dev: false` and no routes or Custom Domain. The Owner
fills in the D1 `database_id` and the `SESSION` KV namespace `id` there, and sets
`EMDASH_ENCRYPTION_KEY` and the two Google secrets with `wrangler secret put`.
