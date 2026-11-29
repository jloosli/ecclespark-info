import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

// Runs against a fresh database (see playwright.config.ts), in order: the empty state is
// checked before any Broadcast exists, then fixtures are created with the EmDash CLI.
test.describe.configure({ mode: "serial" });

const HOUR = 60 * 60 * 1000;

/** Creates a content entry through `emdash content create`, as an Editor's API calls would. */
function createEntry(
	baseURL: string,
	collection: string,
	data: Record<string, string>,
	{ draft = false } = {},
) {
	const args = ["emdash", "content", "create", collection, "--json", "--data", JSON.stringify(data)];
	if (draft) args.push("--draft");
	execFileSync("npx", args, { env: { ...process.env, EMDASH_URL: baseURL }, stdio: "pipe" });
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
	const now = Date.now();
	const at = (offset: number) => new Date(now + offset).toISOString();
	createEntry(baseURL!, "broadcasts", {
		title: "Tomorrow's Meeting",
		starts_at: at(24 * HOUR),
		link: "https://example.com/tomorrow",
	});
	createEntry(baseURL!, "broadcasts", {
		title: "Meeting from yesterday",
		starts_at: at(-25 * HOUR),
		link: "https://example.com/old",
	});
	createEntry(
		baseURL!,
		"broadcasts",
		{ title: "Unpublished Meeting", starts_at: at(48 * HOUR), link: "https://example.com/draft" },
		{ draft: true },
	);
	createEntry(baseURL!, "announcements", {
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
