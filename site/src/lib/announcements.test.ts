import { describe, expect, it } from "vitest";
import { announcementsForPage, type Announcement } from "./announcements";

const now = new Date("2026-12-06T18:00:00Z");

function announcement(overrides: Partial<Announcement<string>> = {}): Announcement<string> {
	return {
		body: "Ward conference is next week.",
		showUntil: null,
		publishedAt: new Date("2026-12-01T17:00:00Z"),
		published: true,
		...overrides,
	};
}

describe("announcementsForPage", () => {
	it.each([
		{ case: "show until is empty", showUntil: null, shown: true },
		{ case: "show until is still ahead", showUntil: "2026-12-06T18:00:00.001Z", shown: true },
		{ case: "show until is exactly now", showUntil: "2026-12-06T18:00:00Z", shown: false },
		{ case: "show until has passed", showUntil: "2026-12-05T18:00:00Z", shown: false },
	])("$case: shown is $shown", ({ showUntil, shown }) => {
		const result = announcementsForPage(
			[announcement({ showUntil: showUntil ? new Date(showUntil) : null })],
			now,
		);
		expect(result).toEqual(shown ? ["Ward conference is next week."] : []);
	});

	it("leaves out unpublished Announcements", () => {
		const result = announcementsForPage(
			[
				announcement({ body: "Draft", published: false }),
				announcement({ body: "Published" }),
				announcement({ body: "Unpublished", published: false, publishedAt: null }),
			],
			now,
		);
		expect(result).toEqual(["Published"]);
	});

	it("shows nothing when there are no Announcements", () => {
		expect(announcementsForPage([], now)).toEqual([]);
	});

	it("lists Announcements newest first", () => {
		const result = announcementsForPage(
			[
				announcement({ body: "Middle", publishedAt: new Date("2026-12-02T12:00:00Z") }),
				announcement({ body: "Oldest", publishedAt: new Date("2026-11-20T12:00:00Z") }),
				announcement({ body: "Newest", publishedAt: new Date("2026-12-05T12:00:00Z") }),
			],
			now,
		);
		expect(result).toEqual(["Newest", "Middle", "Oldest"]);
	});
});
