import { describe, expect, it } from "vitest";
import { MEETING_TIME_ZONE, wallClock } from "./wall-clock";

describe("wallClock", () => {
	it("reads in Mountain Time by default", () => {
		expect(MEETING_TIME_ZONE).toBe("America/Denver");
		expect(wallClock(new Date("2026-12-06T17:00:00Z"))).toEqual({
			weekday: "Sunday",
			date: "December 6",
			time: "10:00 AM",
			zone: "MST",
		});
	});

	it("reads in another zone when given one", () => {
		expect(wallClock(new Date("2026-07-05T16:00:00Z"), "America/New_York")).toEqual({
			weekday: "Sunday",
			date: "July 5",
			time: "12:00 PM",
			zone: "EDT",
		});
	});

	it("throws for an unknown zone", () => {
		expect(() => wallClock(new Date(), "Not/AZone")).toThrow(RangeError);
	});
});
