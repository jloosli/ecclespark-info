import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import { d1, r2 } from "@emdash-cms/cloudflare";
import { defineConfig } from "astro/config";
import emdash from "emdash/astro";
import { google } from "emdash/auth/providers/google";

export default defineConfig({
	output: "server",
	// The Playwright smoke test sets EMDASH_SMOKE_STATE so its throwaway database doesn't
	// touch the one under .wrangler/state that `npm run dev` uses.
	adapter: cloudflare({
		persistState: process.env.EMDASH_SMOKE_STATE ? { path: process.env.EMDASH_SMOKE_STATE } : true,
	}),
	image: {
		layout: "constrained",
		responsiveStyles: true,
	},
	integrations: [
		react(),
		emdash({
			database: d1({ binding: "DB", session: "auto", coalesce: true }),
			storage: r2({ binding: "MEDIA" }),
			// Passkeys are on by default. Google reads EMDASH_OAUTH_GOOGLE_CLIENT_ID and
			// EMDASH_OAUTH_GOOGLE_CLIENT_SECRET (Worker secrets); without them the button
			// reports "provider not configured". Redirect URI:
			// https://ecclespark.info/_emdash/api/auth/oauth/google/callback
			authProviders: [google()],
		}),
	],
	devToolbar: { enabled: false },
});
