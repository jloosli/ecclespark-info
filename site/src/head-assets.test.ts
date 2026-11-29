import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Bookmarks and home-screen shortcuts keep the familiar icon: every icon and
// manifest the base layout links to must be served from public/.
const siteDir = fileURLToPath(new URL("..", import.meta.url));
const publicFile = (href: string) => `${siteDir}public${href}`;
const layout = readFileSync(`${siteDir}src/layouts/Base.astro`, "utf8");
const linkHrefs = [...layout.matchAll(/<link\s+rel="(?:icon|apple-touch-icon|manifest)"[^>]*href="([^"]+)"/g)].map((m) => m[1]);

describe("head icons and manifest", () => {
	it("links the favicons, apple-touch-icon and manifest", () => {
		expect(linkHrefs.sort()).toEqual(
			[
				"/apple-touch-icon.png",
				"/favicon-16x16.png",
				"/favicon-32x32.png",
				"/favicon.ico",
				"/favicon.svg",
				"/site.webmanifest",
			].sort(),
		);
	});

	it.each(linkHrefs)("serves %s from public/", (href) => {
		expect(existsSync(publicFile(href))).toBe(true);
	});

	it("serves every icon the manifest names", () => {
		const manifest = JSON.parse(readFileSync(publicFile("/site.webmanifest"), "utf8")) as { icons: { src: string }[] };
		expect(manifest.icons.length).toBeGreaterThan(0);
		for (const icon of manifest.icons) expect(existsSync(publicFile(icon.src)), icon.src).toBe(true);
	});

	it("leaves robots.txt to the route, not a static file", () => {
		expect(existsSync(publicFile("/robots.txt"))).toBe(false);
	});
});
