# Runbook: ecclespark.info on EmDash

How the Owner switched the site over from Firebase to EmDash on Cloudflare Workers, tears down the old setup, deploys, and recovers when something goes wrong. The background is in [ADR-0001](adr/0001-emdash-on-cloudflare-workers.md) and spec #304.

**This file holds no secret values, and none may ever be added.** Secrets live in the 1Password entry (see [1Password entry](#1password-entry)). Any command marked 🔒 below carries a secret: **run it yourself, in your own terminal**, never through an AI agent, a `!` command, a shared screen or a CI log, and never paste the value into a chat or an issue.

How to read the steps:

- **Terminal** steps run in `site/` of a fresh, up-to-date checkout of `main` (`cd site && npm ci`). Every `npx wrangler` uses the project's pinned Wrangler.
- **Phone** and **Browser** steps are done in a web page, usually the Cloudflare dashboard (dash.cloudflare.com) or the site's admin (`https://ecclespark.info/_emdash/admin`).
- Tick each box as you go.

## Names used everywhere

These match `site/wrangler.jsonc`, `site/astro.config.mjs` and the deploy job in `.github/workflows/site.yml`. If you change one there, change it here.

| Thing | Name |
| --- | --- |
| Worker | `ecclespark-info` |
| D1 database (binding `DB`) | `ecclespark-info` |
| R2 bucket (binding `MEDIA`) | `ecclespark-info-media` |
| KV namespace (binding `SESSION`, sign-in sessions) | `ecclespark-info-session` |
| Durable Object (binding `EMDASH_ROOMS`) | class `EmDashRoom`, declared in `exports` |
| Cron trigger | `* * * * *` (scheduled publishing) |
| Site URL (`EMDASH_SITE_URL` var) | `https://ecclespark.info` |
| Worker secrets | `EMDASH_ENCRYPTION_KEY`, `EMDASH_OAUTH_GOOGLE_CLIENT_ID`, `EMDASH_OAUTH_GOOGLE_CLIENT_SECRET` |
| Google OAuth redirect URI | `https://ecclespark.info/_emdash/api/auth/oauth/google/callback` |
| Admin | `https://ecclespark.info/_emdash/admin` |
| GitHub secrets for the deploy job | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` |
| GitHub repo | `jloosli/ecclespark-info` |

## Why nothing is deployed before the switch-over

EmDash's setup wizard can't be protected: **whoever reaches `/_emdash/admin` first on a fresh database gets the Admin role.** So the Worker has `workers_dev: false` and no route or Custom Domain until switch-over day, there are no preview deploys, and the first deploy and claiming the Admin role (as the Owner) happen back to back. Passkeys and the Google redirect are also bound to `https://ecclespark.info`, so sign-in would not work on a `workers.dev` or preview address anyway. Test changes locally with `npx astro dev` or `npx wrangler dev` instead.

## Before the switch-over

Do all of these in the week before. Pick a **Monday** for the switch-over, so it can't clash with the Sunday Meeting.

### 1. Google OAuth client (Browser)

The client lives in its **own** Google Cloud project, so it survives the Firebase teardown.

- [ ] In console.cloud.google.com, create a new project (for example `ecclespark-info-auth`). Not the Firebase project `ecclespark-info`.
- [ ] **APIs & Services → OAuth consent screen:** User type External. App name "Eccles Park", your support email. Scopes: only the defaults (`openid`, `email`, `profile`). Publish the app (sign-in-only scopes need no Google review), so it doesn't stay in Testing mode.
- [ ] **APIs & Services → Credentials → Create credentials → OAuth client ID:** type Web application. Authorized redirect URI, exactly:
  `https://ecclespark.info/_emdash/api/auth/oauth/google/callback`
- [ ] Copy the client ID and client secret straight into the 1Password entry. Don't paste them anywhere else.

### 2. Cloudflare account (Browser)

- [ ] The Cloudflare account has its **own** login (not "Sign in with Google" through your Google account), with 2FA on. Save the 2FA recovery codes in 1Password.
- [ ] **Workers & Pages → Plans:** upgrade to **Workers Paid** ($5/month). Admin saves exceed the Free plan's 10 ms CPU limit, and D1 Time Travel keeps 30 days on Paid (7 on Free).
- [ ] Note the **Account ID** (Workers & Pages overview, right-hand side) in 1Password.

### 3. Create D1, R2 and KV and put their IDs in the config (Terminal)

- [ ] Sign in and check the account:
  ```sh
  npx wrangler login
  npx wrangler whoami
  ```
- [ ] Each `create` command below then offers to add the binding to `wrangler.jsonc` for you. Answer **No** every time: the bindings are already there, under the names the site reads, and the extra one Wrangler adds fails `npm run verify` (`site/wrangler.test.ts`).
- [ ] Create the database and note the `database_id` it prints:
  ```sh
  npx wrangler d1 create ecclespark-info
  ```
- [ ] Create the media bucket:
  ```sh
  npx wrangler r2 bucket create ecclespark-info-media
  ```
- [ ] Create the sessions namespace and note the `id` it prints:
  ```sh
  npx wrangler kv namespace create ecclespark-info-session
  ```
- [ ] In `site/wrangler.jsonc`, uncomment `database_id` under `d1_databases` and `id` under `kv_namespaces`, and fill in the two IDs. They are identifiers, not secrets. Commit this on a branch and merge it to `main` through a PR.
- [ ] Put the database ID and KV ID in 1Password too.

### 4. Worker secrets 🔒 (Terminal, your own)

Run these **yourself, in your own terminal**. `wrangler secret put` asks for the value at a prompt, so it never lands in your shell history. If the Worker doesn't exist yet, Wrangler offers to create it with the secret: say yes. That creates an empty placeholder Worker, not the site, so there is no setup wizard to claim; the real deploy replaces it on switch-over day.

- [ ] Generate the encryption key, save it in 1Password, then set it:
  ```sh
  npx emdash secrets generate
  npx wrangler secret put EMDASH_ENCRYPTION_KEY
  ```
- [ ] Set the two Google secrets from 1Password:
  ```sh
  npx wrangler secret put EMDASH_OAUTH_GOOGLE_CLIENT_ID
  npx wrangler secret put EMDASH_OAUTH_GOOGLE_CLIENT_SECRET
  ```
- [ ] Check the names (values are never shown):
  ```sh
  npx wrangler secret list
  ```

### 5. 1Password entry

- [ ] Fill in every field listed under [1Password entry](#1password-entry).

### 6. Rehearse one D1 Time Travel restore (Terminal)

On a **throwaway** database, never on `ecclespark-info`.

- [ ] Create it and add one row:
  ```sh
  npx wrangler d1 create ecclespark-tt-rehearsal
  npx wrangler d1 execute ecclespark-tt-rehearsal --remote --command "CREATE TABLE t (x INTEGER); INSERT INTO t VALUES (1);"
  ```
- [ ] Wait a minute, then note the bookmark it prints:
  ```sh
  npx wrangler d1 time-travel info ecclespark-tt-rehearsal
  ```
- [ ] Change the data, then restore to the bookmark (it asks to confirm and prints the bookmark it replaced):
  ```sh
  npx wrangler d1 execute ecclespark-tt-rehearsal --remote --command "INSERT INTO t VALUES (2);"
  npx wrangler d1 time-travel restore ecclespark-tt-rehearsal --bookmark=<bookmark>
  ```
- [ ] Check that only the `1` row is back, then delete the throwaway database:
  ```sh
  npx wrangler d1 execute ecclespark-tt-rehearsal --remote --command "SELECT * FROM t;"
  npx wrangler d1 delete ecclespark-tt-rehearsal
  ```

### 7. Re-check DNS (Phone)

Cloudflare dashboard → `ecclespark.info` → **DNS → Records**. It should show exactly:

- [ ] apex `A ecclespark.info → 199.36.158.100` (Firebase Hosting). Note whether it is **DNS only** or **Proxied**.
- [ ] `TXT ecclespark.info → hosting-site=ecclespark-info`
- [ ] **no** `www` record
- [ ] **no** MX records
- [ ] no CNAME on the apex (a CNAME would block the Custom Domain)

Write anything unexpected down before going further.

## Switch-over (Monday)

Have your phone, laptop and 1Password open. Steps 1 and 2 happen **back to back**, with nothing in between: from the moment the Custom Domain is live until you finish setup, anyone could claim the Admin role.

### 1. Add the Custom Domain and deploy (Terminal)

- [ ] On a branch from up-to-date `main`, add this to `site/wrangler.jsonc` (top level, next to `workers_dev`):
  ```jsonc
  "routes": [{ "pattern": "ecclespark.info", "custom_domain": true }],
  ```
- [ ] In the Cloudflare dashboard, **DNS → Records**: delete the apex `A ecclespark.info → 199.36.158.100` record (Firebase). Leave the `TXT` record. Wrangler won't take over a hostname that already has a DNS record (it fails with `code: 100117`), and the site is down from here until the deploy finishes, so go straight on.
- [ ] Build and deploy from that branch:
  ```sh
  cd site
  npm ci
  npm run build
  npx wrangler deploy
  ```
- [ ] Wrangler attaches `ecclespark.info` as the Worker's Custom Domain. This is the cutover. If the page shows a certificate error or the old site, wait a minute or two and reload.
- [ ] Note the Version ID that `wrangler deploy` prints.

### 2. Claim the Admin role (as the Owner), immediately (Phone or Browser)

- [ ] Open `https://ecclespark.info/_emdash/admin` and finish the setup wizard. Use your own Google account or a passkey. **Leave sample content unticked.**
- [ ] Check you are signed in as Admin (your account shows under **Users** with the Admin role).
- [ ] Commit the `routes` change and open a PR for it, so `main` matches what's deployed. Merge it once CI is green.

### 3. Check the timezone and Go live (Browser)

- [ ] **Settings → General** (the page is titled General Settings): under **Reading**, check **Timezone** is `America/Denver` (the seed sets it). If it isn't, set it and press **Save**.
- [ ] Then, on the same page under **Site Status**, press **Go live**. Status changes from Staging to Live.

### 4. Enter the next Broadcast and check it (Phone)

- [ ] In the admin, add Sunday's Broadcast (title, start time in Mountain Time, link) and publish it.
- [ ] On your phone, open `https://ecclespark.info`: the Broadcast is in the hero card and the Join button opens the link. Check `https://ecclespark.info/robots.txt` shows `Disallow: /`.

### 5. Register passkeys (Phone and laptop)

- [ ] Tap your round initial (top right) → **Security Settings** (also **Settings → Security**), then **Add Passkey**: once on your phone, then on your laptop.

### 6. Invite both Editors (Browser)

- [ ] **Users → Invite User**, once per Editor: **Email address** of the **Google account they will sign in with**, **Role** Editor (it defaults to Author), then **Send Invite**. Without an email provider, copy each invite link (single-use, expires after 7 days).
- [ ] Before sending it, replace the `<Owner's name and phone number>` placeholder at the end of the [Editor guide](editor-guide.md) with your name and number (in the copy you text; keep the repo copy free of personal details if you prefer).
- [ ] Text each Editor their invite link together with the Editor guide.

### 7. `www` redirect (Phone or Browser)

- [ ] **DNS → Records → Add record:** type `A`, name `www`, IPv4 `192.0.2.1` (a placeholder that never receives traffic), **Proxied** (orange cloud).
- [ ] **Rules → Redirect Rules → Create rule:** when **Hostname** equals `www.ecclespark.info`, redirect with a **Dynamic** URL `concat("https://ecclespark.info", http.request.uri.path)`, status **301**, **Preserve query string** on. Deploy the rule.
- [ ] On your phone, open `https://www.ecclespark.info/robots.txt`: it lands on `https://ecclespark.info/robots.txt`.

### 8. Done for today

- [ ] Note the switch-over date.

## Later, once GitHub Actions can deploy

When the deploy-job PR is ready:

- [ ] In Cloudflare, **My Profile → API Tokens → Create Token** from the **Edit Cloudflare Workers** template, scoped to this account and the `ecclespark.info` zone, and add **D1 Edit** if it isn't listed. Save it in 1Password as `CLOUDFLARE_API_TOKEN`.
- [ ] 🔒 **In your own terminal**, add both GitHub secrets. `gh` prompts for each value:
  ```sh
  gh secret set CLOUDFLARE_API_TOKEN -R jloosli/ecclespark-info
  gh secret set CLOUDFLARE_ACCOUNT_ID -R jloosli/ecclespark-info
  ```
  For the account ID, paste only the 32 characters `npx wrangler whoami` shows under Account ID, with no quotes. The deploy job checks its shape before it runs Wrangler.
- [ ] GitHub → **Settings → Branches** (or Rules) for `main`: require the status check `test` (the `Site` workflow; it runs on every PR, so you can do this any time, and the sooner the better: until it's required, Dependabot auto-merge doesn't wait for the site's CI).
- [ ] Merge the deploy-job PR. From then on every merge to `main` that touches `site/` (or `.github/workflows/site.yml`) runs the `deploy` job in the `Site` workflow once `test` passes. Before `wrangler deploy`, the job writes the Time Travel bookmark and the live Worker version into the run's **Summary** page; if it can't get them, it doesn't deploy. Deploys run one at a time; if several merges land close together, a waiting deploy is replaced by the newer one, and a run whose commit is no longer the newest site change on `main` skips its deploy (its summary says so), so older code never replaces newer. Pull requests never deploy.

## Teardown of the Firebase setup

The Owner ended the 2-week rollback window early, on 2026-12-06: there is no going back to Firebase. The cleanup PR (#339) removed the Angular app, the Cloud Functions and their workflows from the repo; none of the steps below needs a file from it (checked in firebase-tools' source: `functions:delete` takes the project from `--project`, not `firebase.json`).

The YouTube automation may come back one day, so its settings are saved in 1Password before the project goes (step 3). Its code is in git history at commit `64995df`: `functions/src/youtube.ts`, `functions/src/index.ts` and `functions/scripts/get-owner-token.ts`.

The teardown finished on 2026-12-07. In this order:

1. [ ] *(Optional; the Owner skipped it.)* **Firestore JSON export, kept outside the repo.** Export the `streams` and `announcements` collections (and any other collection the Firestore console shows) to JSON files in a private folder on your own machine, never in this repo: they contain email addresses. One way, with `gcloud auth application-default login` done first and `firebase-admin` installed in a scratch folder outside the repo:
   ```sh
   node -e 'const a=require("firebase-admin");a.initializeApp({projectId:"ecclespark-info"});a.firestore().listCollections().then(async cs=>{const o={};for(const c of cs){o[c.id]=(await c.get()).docs.map(d=>({id:d.id,...d.data()}))}console.log(JSON.stringify(o,null,2))})' > firestore-export.json
   ```
2. [x] **Delete the Cloud Functions and the scheduler job.** Done 2026-12-06. `functions:delete` also removed the `manageStreamStatuses` scheduler job; the `list` commands showed none left:
   ```sh
   npx firebase-tools functions:delete createBroadcast deleteBroadcast manageStreamStatuses --project ecclespark-info --force
   gcloud functions list --project ecclespark-info
   gcloud scheduler jobs list --project ecclespark-info --location us-central1
   ```
3. [x] 🔒 **Save the YouTube settings in 1Password** (your own terminal). Done 2026-12-07. Each command prints one secret's value; paste it straight into the 1Password entry under the same name, then clear the terminal:
   ```sh
   gcloud secrets versions access latest --secret=YOUTUBE_CLIENT_ID --project ecclespark-info
   gcloud secrets versions access latest --secret=YOUTUBE_CLIENT_SECRET --project ecclespark-info
   gcloud secrets versions access latest --secret=YOUTUBE_OWNER_REFRESH_TOKEN --project ecclespark-info
   gcloud secrets versions access latest --secret=YOUTUBE_STREAM_ID --project ecclespark-info
   ```
   Know what survives: the YouTube OAuth client belongs to the `ecclespark-info` project (its client ID starts with that project's number), so deleting the project in step 5 ends the client ID, the client secret and the refresh token. Only `YOUTUBE_STREAM_ID` (the YouTube stream key's ID) stays usable. Bringing the automation back means a new OAuth client in a Google Cloud project that still exists and a fresh owner token (`get-owner-token.ts`).
4. [x] **Revoke the YouTube OAuth grant.** Done 2026-12-07: the Owner's connections list had no YouTube app left, so there was nothing to remove. To check: signed in as the Google account that owns the YouTube channel, open myaccount.google.com → **Security → Your connections to third-party apps & services**, find the ecclespark app and remove its access.
5. [x] **Delete the Firebase/GCP project** `ecclespark-info`, only after step 3. Done 2026-12-07; restorable until about 2027-01-06 with `gcloud projects undelete ecclespark-info`. How: Firebase console → Project settings → **Delete project** (or `gcloud projects delete ecclespark-info`). This also deletes the `YOUTUBE_*` secrets in its Secret Manager. Make sure it is not the separate project that holds the EmDash Google OAuth client.
6. [x] **Remove the TXT record** `hosting-site=ecclespark-info` in Cloudflare DNS. Done 2026-12-07.
7. [x] **Delete the old GitHub secrets.** Done 2026-12-06. These carry no values, so any terminal is fine:
   ```sh
   for s in NG_FIREBASE_API_KEY NG_FIREBASE_APP_ID NG_FIREBASE_AUTH_DOMAIN NG_FIREBASE_MESSAGING_SENDER_ID NG_YOUTUBE_API_KEY NG_YOUTUBE_CHANNEL_ID NG_YOUTUBE_CLIENT_ID NG_YOUTUBE_STREAM_ID FIREBASE_SERVICE_ACCOUNT_ECCLESPARK_INFO HUGO_AIRTABLE_BASE HUGO_AIRTABLE_READ_TOKEN HUGO_AIRTABLE_READ_WRITE_TOKEN HUGO_API_KEY HUGO_API_PROJECT_ID HUGO_CHANNEL_ID HUGO_CLIENT_ID HUGO_STREAM_ID BUILD_TOKEN PUSH_KEY; do gh secret delete "$s" -R jloosli/ecclespark-info; done
   gh secret list -R jloosli/ecclespark-info
   ```
   Only `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are left.

## Updates and rollback

### Before every local deploy, record two things (Terminal)

```sh
npx wrangler d1 time-travel info ecclespark-info
npx wrangler deployments list
```

Note the **bookmark** from the first and the **Version ID** of the live deployment from the second (the deploy job does this for you in its summary). EmDash applies database migrations on the first request after a deploy, so the bookmark must be taken **before** `wrangler deploy`.

### Roll back a bad deploy (Terminal)

- [ ] Code only, when the database didn't change or the old code still runs on it:
  ```sh
  npx wrangler rollback <version-id> --message "why"
  ```
  It never touches D1, R2 or KV data. Only the 100 most recent versions are eligible, and versions older than 30 days may be gone.
- [ ] If the database changed too (an EmDash update with migrations, or bad data), restore it as well:
  ```sh
  npx wrangler d1 time-travel restore ecclespark-info --bookmark=<bookmark>
  ```
  - It restores the **whole database** in place, to any minute in the last **30 days** (Workers Paid). Anything entered after that point (Broadcasts, Announcements, new users) is lost and must be re-entered.
  - It prints the bookmark of the state it replaced: note it, because restoring to it undoes the restore.
  - It doesn't restore R2 media, KV sessions or secrets. Editors may have to sign in again.
  - Without a noted bookmark, use `--timestamp=<RFC 3339 time just before the deploy>`.
- [ ] If the old code can't run on the migrated database, restore the database **and** roll back the code together (both commands above).

### The Durable Object caveat

`wrangler rollback` is **blocked** across a Durable Object class change: a release that adds, renames or deletes a class in `exports` (today only `EmDashRoom`). If an EmDash update ever does that, read its upgrade notes first, and know that you can't roll back past that deploy; the fix is to roll forward. Rollback is also blocked if a bound D1, R2 or KV resource was deleted or changed between versions. Keep the `exports` form for good: a Worker can't go back to a `migrations` array.

## Owner lockout

1. **Lost a passkey:** at `https://ecclespark.info/_emdash/admin`, tap **Google** (under "Or continue with") with your Google account, then add a new passkey under your round initial → **Security Settings** → **Add Passkey**, and remove the lost one.
2. **Lost both passkeys and the Google account (last resort, unsupported):** promote a user directly in the database. Cloudflare has its own login, so this still works without Google. EmDash's roles are `users.role` **50 = Admin**, **40 = Editor**.
   - [ ] Take a bookmark first: `npx wrangler d1 time-travel info ecclespark-info`.
   - [ ] Look before changing anything (the schema can change between EmDash releases):
     ```sh
     npx wrangler d1 execute ecclespark-info --remote --command "SELECT id, email, role, disabled FROM users;"
     ```
   - [ ] Promote an Editor who can still sign in (their `disabled` must be `0`):
     ```sh
     npx wrangler d1 execute ecclespark-info --remote --command "UPDATE users SET role = 50 WHERE email = '<editor email>';"
     ```
   - [ ] That Editor invites your new Google account from **Users → Invite User**. Once you're in, promote yourself to 50 the same way and set their role back to 40.
   - If it goes wrong, restore the bookmark.

## 1Password entry

One entry, "ecclespark.info (Cloudflare / EmDash)". It holds the values; this list is **names only**.

- Cloudflare login (email), password, 2FA recovery codes
- Cloudflare Account ID (`CLOUDFLARE_ACCOUNT_ID`)
- `CLOUDFLARE_API_TOKEN` (the deploy token, once created)
- `EMDASH_ENCRYPTION_KEY`
- `EMDASH_OAUTH_GOOGLE_CLIENT_ID`
- `EMDASH_OAUTH_GOOGLE_CLIENT_SECRET`
- Google Cloud project that holds the OAuth client (name and ID)
- Worker name `ecclespark-info`
- D1 database `ecclespark-info` and its database ID
- R2 bucket `ecclespark-info-media`
- KV namespace `ecclespark-info-session` and its ID
- Switch-over date
- `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_OWNER_REFRESH_TOKEN`, `YOUTUBE_STREAM_ID` (kept in case the YouTube automation comes back; only the stream ID still works once the Firebase project is deleted)

## No backups, by design

There are no scheduled dumps, no `emdash site export`, no R2 backups. The content goes stale within days (a Broadcast drops off 24 hours after it starts), so D1 Time Travel's 30 days plus the code in git cover every realistic mistake. If the Cloudflare account itself is lost, recovery is a fresh install: new resources, the secrets from 1Password, deploy, claim the Admin role (as the Owner), re-invite the Editors and re-enter the next Broadcast.
