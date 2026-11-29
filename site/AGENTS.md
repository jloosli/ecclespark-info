# site/ — ecclespark.info on EmDash

An EmDash (Astro) site on Cloudflare Workers: one public page with the weekly Meeting's
Broadcasts and any Announcements, edited in the admin at `/_emdash/admin`. Spec #304,
ADR-0001 (`../docs/adr/`). Use the terms in `../GLOSSARY.md`: Meeting, Broadcast,
Announcement, Editor, Owner (never "stream", "notice", "Admin" for a person).

## Commands (from `site/`)

```sh
npx astro dev --ignore-lock   # dev server, foreground (plain `astro dev` backgrounds itself)
npm run check                 # astro check
npm test                      # Vitest
npm run build                 # astro build
```

Local admin without passkeys: `/_emdash/api/setup/dev-bypass?redirect=/_emdash/admin`.
Delete `.wrangler/` for a fresh local database.

## Layout

| Path | What it is |
| --- | --- |
| `seed/seed.json` | Schema: `broadcasts` (title, starts_at, link) and `announcements` (internal title, body, show_until); both `routable: false`. Timezone America/Denver. |
| `src/lib/` | Pure visibility and formatting modules (`broadcasts.ts`, `announcements.ts`, `visitor-zone.ts`, `wall-clock.ts`). No EmDash/Astro imports; the caller passes `now`. Unit-tested. |
| `src/pages/index.astro` | Queries both collections, maps entries (ISO strings → Date, status → `published`), calls the lib modules. |
| `src/components/` | `Broadcasts.astro`, `Announcements.astro`: render what the lib returned, no rules. |
| `src/layouts/Base.astro` | Head icons, header (site title + tagline from Settings), global styles. |
| `src/pages/robots.txt.ts` | `Disallow: /` for everything; keep no `public/robots.txt`. |
| `src/worker.ts` | Worker entry: EmDash handler, cron `scheduled()` for scheduled publishing, co-editing room exports. |

## Rules

- Visibility rules live in `src/lib/` only, tested with Vitest. Keep the `published` check there.
- Times are always shown in Mountain Time (`MEETING_TIME_ZONE` in `src/lib/wall-clock.ts`).
- No plugins (no sandbox, no Worker Loader) and no caching: the home page sends `Cache-Control: no-cache`.
- Custom datetime fields come back as ISO strings; convert before passing to `src/lib/`.
- Test files never go in `src/pages/` (a `.ts` there becomes a route).
- Style: tabs, double quotes (`.editorconfig`). Plain scoped CSS, no Tailwind.
- Deploying and the switch-over are in `../docs/runbook.md`; Editor how-to in `../docs/editor-guide.md`.
