import { describe, expect, it } from "vitest";
import { siteIdentity } from "./site-identity";

describe("siteIdentity", () => {
	it.each([
		["no settings", undefined],
		["unset fields", {}],
		["cleared fields", { title: "", tagline: "" }],
		["blank fields", { title: "  ", tagline: "\t" }],
	])("falls back to the defaults for %s", (_, settings) => {
		expect(siteIdentity(settings)).toEqual({
			siteTitle: "Eccles Park Ward Information",
			siteTagline: "The Church of Jesus Christ of Latter-day Saints",
		});
	});

	it("uses the values from Settings", () => {
		expect(siteIdentity({ title: "Ward news", tagline: "Weekly" })).toEqual({
			siteTitle: "Ward news",
			siteTagline: "Weekly",
		});
	});
});
