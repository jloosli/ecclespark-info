import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// Runs against a fresh database (see playwright.config.ts), in order: the empty state is
// checked before any Broadcast exists, then fixtures are created with the EmDash CLI.
test.describe.configure({ mode: "serial" });

const HOUR = 60 * 60 * 1000;

// The CLI prefers EMDASH_TOKEN, then a token saved by `emdash login`, over dev-bypass. Either
// belongs to the developer's own dev database, not this fresh one, so give it neither.
const { EMDASH_TOKEN: _token, ...cliEnv } = process.env;
const cliConfigHome = mkdtempSync(join(tmpdir(), "emdash-smoke-"));

/** Creates a content entry through `emdash content create`, as an Editor's API calls would. */
function createEntry(
	baseURL: string,
	collection: string,
	data: Record<string, string>,
	{ draft = false } = {},
) {
	const args = ["emdash", "content", "create", collection, "--json", "--data", JSON.stringify(data)];
	if (draft) args.push("--draft");
	execFileSync("npx", args, {
		env: { ...cliEnv, EMDASH_URL: baseURL, XDG_CONFIG_HOME: cliConfigHome },
		stdio: "pipe",
		// execFileSync blocks Playwright's own timeout, so a stuck call needs its own limit.
		timeout: 30_000,
	});
}

function createBroadcast(
	baseURL: string,
	data: { title: string; starts_at: string; link: string },
	options?: { draft?: boolean },
) {
	createEntry(baseURL, "broadcasts", data, options);
}

function createAnnouncement(baseURL: string, data: { title: string; body: string }) {
	createEntry(baseURL, "announcements", data);
}

/** An ISO timestamp `offset` ms after `now`. */
function isoFromNow(now: number, offset: number) {
	return new Date(now + offset).toISOString();
}

// Finish EmDash setup without sample content, so the CLI can sign in through dev-bypass.
test.beforeAll(async ({ request }) => {
	const response = await request.get("/_emdash/api/setup/dev-bypass?content=0");
	expect(response.ok()).toBe(true);
});

test("/robots.txt keeps every crawler out", async ({ request }) => {
	const response = await request.get("/robots.txt");
	expect(response.status()).toBe(200);
	expect(await response.text()).toMatch(/^Disallow: \/$/m);
});

test("with no Broadcasts, the empty-state box appears", async ({ page }) => {
	const response = await page.goto("/");
	expect(response?.status()).toBe(200);
	await expect(page.getByText("No broadcast is posted yet.")).toBeVisible();
});

test("the home page shows the right Broadcasts and Announcements", async ({ page, baseURL }) => {
	// Four CLI calls against a cold dev server can outlast the default 30 s.
	test.setTimeout(150_000);
	const url = baseURL!;
	const now = Date.now();
	createBroadcast(url, {
		title: "Tomorrow's Meeting",
		starts_at: isoFromNow(now, 24 * HOUR),
		link: "https://example.com/tomorrow",
	});
	createBroadcast(url, {
		title: "Meeting from yesterday",
		starts_at: isoFromNow(now, -25 * HOUR),
		link: "https://example.com/old",
	});
	createBroadcast(
		url,
		{ title: "Unpublished Meeting", starts_at: isoFromNow(now, 48 * HOUR), link: "https://example.com/draft" },
		{ draft: true },
	);
	createAnnouncement(url, {
		title: "Smoke announcement",
		body: "The **hall** is open early.",
	});

	const response = await page.goto("/");
	expect(response?.status()).toBe(200);

	const hero = page.getByRole("region", { name: "This week's broadcast" });
	await expect(hero.getByRole("heading", { name: "Tomorrow's Meeting" })).toBeVisible();
	await expect(hero.getByRole("link", { name: "Join the broadcast" })).toHaveAttribute(
		"href",
		"https://example.com/tomorrow",
	);
	await expect(page.getByText("Meeting from yesterday")).toHaveCount(0);
	await expect(page.getByText("Unpublished Meeting")).toHaveCount(0);
	await expect(page.getByText("No broadcast is posted yet.")).toHaveCount(0);

	const announcements = page.getByRole("region", { name: "Announcements" });
	await expect(announcements.getByText("is open early.")).toBeVisible();
	await expect(announcements.locator("strong", { hasText: "hall" })).toBeVisible();
});

test("/_emdash/admin responds", async ({ page }) => {
	const response = await page.goto("/_emdash/admin");
	expect(response?.status()).toBe(200);
	await expect(page).toHaveURL(/\/_emdash\/admin/);
});
