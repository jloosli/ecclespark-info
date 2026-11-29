import { defineConfig, devices } from "@playwright/test";

// Smoke test against `astro dev` (spec #304, seam 2). The dev server gets its own local
// database under .wrangler/smoke, wiped on every run, so your own dev data is left alone.
// Port 4321 matches EMDASH_SITE_URL in .env (copied from .env.example by `npm run dev`).
const PORT = 4321;
const SMOKE_STATE = ".wrangler/smoke";

export default defineConfig({
	testDir: "e2e",
	fullyParallel: false,
	workers: 1,
	forbidOnly: !!process.env.CI,
	retries: 0,
	reporter: process.env.CI ? [["list"], ["github"]] : "list",
	use: {
		baseURL: `http://localhost:${PORT}`,
		trace: "retain-on-failure",
	},
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: `rm -rf ${SMOKE_STATE} && npm run dev -- --port ${PORT}`,
		env: { EMDASH_SMOKE_STATE: SMOKE_STATE },
		url: `http://localhost:${PORT}/robots.txt`,
		// Never run against a server you already have open: it has its own database.
		reuseExistingServer: false,
		timeout: 120_000,
	},
});
