import { validateSeed } from "emdash";
import { describe, expect, it } from "vitest";
import seed from "./seed.json" with { type: "json" };

type Field = { slug: string; type: string; required?: boolean };
type Collection = { slug: string; supports?: string[]; fields: Field[] };

const collections = seed.collections as Collection[];
const collection = (slug: string) => {
	const found = collections.find((c) => c.slug === slug);
	if (!found) throw new Error(`no ${slug} collection in the seed`);
	return found;
};
const fieldsOf = (slug: string) =>
	Object.fromEntries(
		collection(slug).fields.map((f) => [f.slug, { type: f.type, required: f.required === true }]),
	);

describe("seed", () => {
	it("passes EmDash's own seed validation", () => {
		const result = validateSeed(seed);
		expect(result.errors).toEqual([]);
		expect(result.valid).toBe(true);
	});

	it("defines exactly the Broadcasts and Announcements collections (no Posts or Pages)", () => {
		expect(collections.map((c) => c.slug).sort()).toEqual(["announcements", "broadcasts"]);
	});

	it("gives a Broadcast a required title, start time and link, and nothing else", () => {
		expect(fieldsOf("broadcasts")).toEqual({
			title: { type: "string", required: true },
			starts_at: { type: "datetime", required: true },
			link: { type: "url", required: true },
		});
	});

	it("gives an Announcement a required body, an optional show-until time and an optional internal title", () => {
		expect(fieldsOf("announcements")).toEqual({
			title: { type: "string", required: false },
			body: { type: "portableText", required: true },
			show_until: { type: "datetime", required: false },
		});
	});

	it("keeps drafts and scheduled publishing on for both collections", () => {
		for (const slug of ["broadcasts", "announcements"]) {
			const supports = collection(slug).supports ?? [];
			expect(supports).toContain("drafts");
			expect(supports).not.toContain("no-scheduling");
		}
	});

	it("sets the real site title and tagline", () => {
		expect(seed.settings.title).toBe("Eccles Park Ward Information");
		expect(seed.settings.tagline).not.toBe("Built with EmDash");
		expect(seed.settings.tagline.length).toBeGreaterThan(0);
	});

	it("seeds no sample content, menus or taxonomies", () => {
		expect(seed).not.toHaveProperty("content");
		expect(seed).not.toHaveProperty("menus");
		expect(seed).not.toHaveProperty("taxonomies");
	});
});
