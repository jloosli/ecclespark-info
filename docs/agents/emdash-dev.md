# Working on site/ locally

Reference for running the EmDash admin, creating test content, and driving a browser against `site/`. Commands run from `site/`.

## Dev server and local database

- `npm run dev` starts `astro dev` in the foreground and, on first run, copies `.env.example` to `.env`. That `.env` sets `EMDASH_SITE_URL` to localhost. Without it, a signed-out `/_emdash/admin` redirects to the **live** https://ecclespark.info. A shell `EMDASH_SITE_URL=…` has no effect; only `site/.env` overrides the `wrangler.jsonc` value. Change the port in `.env` if you use `--port`.
- Google sign-in reads `EMDASH_OAUTH_GOOGLE_CLIENT_ID` / `_SECRET` from `site/.env`. Without them, `/_emdash/api/auth/oauth/google` 302s to `login?error=provider_not_configured`.
- Fresh database: delete `.wrangler/`. The seed applies on the first request.
- Built Worker against the same local database: `npm run build`, then `npx wrangler dev -c dist/server/wrangler.json --port N --persist-to .wrangler/state`. Dev-bypass returns 403 there, so create content under `astro dev` first.
- Smoke test: `npm run test:smoke` starts its own `astro dev` on port 4321 (stop yours first) with `EMDASH_SMOKE_STATE=.wrangler/smoke`, a throwaway database wiped on every run, so `.wrangler/state` is left alone. Failure traces land in `test-results/`.
- Stop dev servers you start. A backgrounded `astro dev` is stopped with TaskStop or `pkill -f 'astro.mjs dev'`.

## Signing in and the API

- Local admin without passkeys: open `/_emdash/api/setup/dev-bypass?redirect=/_emdash/admin`. With curl: `curl -c cj 'http://localhost:PORT/_emdash/api/setup/dev-bypass?content=0'`, then pass `-b cj`. Quote URLs containing `?` in zsh.
- Schema check: `curl -b cj http://localhost:PORT/_emdash/api/manifest`. Core `category`/`tag` taxonomies show up even though the seed defines none; ignore them.
- Mutating API calls need the header `X-EmDash-Request: 1` (otherwise `CSRF_REJECTED`). Example invite: `curl -b cj -H 'X-EmDash-Request: 1' -H 'Content-Type: application/json' -X POST -d '{"email":"x@example.com","role":40}' …/_emdash/api/auth/invite`. Role numbers: 50 Admin, 40 Editor.

## Test content from the CLI

- `EMDASH_URL=http://localhost:PORT npx emdash content create broadcasts --json --data '{"title":"…","starts_at":"2026-12-06T10:00:00-07:00","link":"https://…"}'`. Datetimes need an explicit offset. Entries are published by default; add `--draft` for a draft. A missing required field exits 1 with `ERROR <field>: …`.
- Announcement `body` accepts markdown (`**bold**`, `[link](url)`, blank-line paragraphs) and is stored as Portable Text. The CLI echoes it back as markdown.
- Custom datetime fields come back from queries as ISO strings, not `Date`.
- Scheduled entries go live on the next cron tick (up to a minute late), not on request.

## Admin labels (checked at 390px under astro dev)

- Mobile sidebar: top-left button. Dashboard has "+ Broadcast" / "+ Announcement"; collection lists have "Add New".
- Editor form: "Save draft", then "Publish" → dialog "Publish now?" → "Publish now". Scheduling is under "Show settings" → "Schedule" → "Schedule publication"; it shows the **browser's** time zone. Editing a published entry autosaves a draft and the button becomes "Publish changes". Unpublish is the globe-with-x icon ("Unpublish Broadcast").
- Start time is typed in the site time zone in segmented fields (MM/DD/YYYY hh:mm AM/PM). With chrome-devtools, click each segment and type; the year segment swallows extra digits.
- "Live View" links to `/broadcasts/<slug>`, which 404s because collections are `routable: false`. This is expected.
- Account menu (round initial): "Security Settings" ("Passkeys" → "Add Passkey"), "Settings" → "General" (Site Status "Go live", Reading → Timezone, "Save"), "Log out".
- Login: "Sign in with Passkey", then "Google". Users → "Invite User": the role defaults to **Author**.
- Under `astro dev` a console email provider is active, so invites print their link in the dev server log and login offers "Sign in with email link". Production has no email provider, so the "Copy invite link" screen can't be seen locally.

## Wrangler failures

- The full log of every Wrangler command (the API request and the error code) is in `~/Library/Preferences/.wrangler/logs/`, one file per run, named by UTC time. It also shows which commands an Owner already ran, e.g. after a wizard stopped partway.

## Browser checks (chrome-devtools MCP)

- Phone viewport: emulate `390x844x3,mobile,touch`.
- No time-zone emulation. Fake one with a `navigate_page` initScript that wraps `Intl.DateTimeFormat` to default `timeZone`. This Mac runs in America/Denver.
- JavaScript off: render the fetched HTML in an iframe with `sandbox="allow-same-origin"` (no `allow-scripts`).
- `take_screenshot` paths must be inside the worktree (use `tmp/`, gitignored). `evaluate_script` needs a `pageId` from `list_pages`.
