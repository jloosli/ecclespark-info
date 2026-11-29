import { describe, expect, it } from "vitest";
import { visitorZoneLine } from "./visitor-zone";

// Sunday 6 December 2026, 10:00 AM MST
const startsAt = new Date("2026-12-06T17:00:00Z");

describe("visitorZoneLine", () => {
	it("says the time and abbreviation where a Chicago visitor is", () => {
		expect(visitorZoneLine(startsAt, "America/Chicago")).toBe("11:00 AM where you are (CST)");
	});

	it("adds the weekday when the visitor's weekday differs from Denver's", () => {
		expect(visitorZoneLine(startsAt, "Pacific/Auckland")).toBe(
			"Monday 6:00 AM where you are (GMT+13)",
		);
	});

	it("adds the weekday when the visitor is a day behind Denver", () => {
		const earlySunday = new Date("2026-12-06T07:30:00Z"); // Sunday 12:30 AM MST
		expect(visitorZoneLine(earlySunday, "Pacific/Honolulu")).toBe(
			"Saturday 9:30 PM where you are (HST)",
		);
	});

	it.each([
		{ case: "a Denver visitor", zone: "America/Denver" },
		{ case: "a Boise visitor (also Mountain Time)", zone: "America/Boise" },
		{ case: "a Phoenix visitor in winter, when Phoenix matches MST", zone: "America/Phoenix" },
	])("gives no line for $case", ({ zone }) => {
		expect(visitorZoneLine(startsAt, zone)).toBeNull();
	});

	it("gives a line for a Phoenix visitor in summer, when Denver is on MDT", () => {
		const july = new Date("2026-07-05T16:00:00Z"); // Sunday 10:00 AM MDT
		expect(visitorZoneLine(july, "America/Phoenix")).toBe("9:00 AM where you are (MST)");
	});

	it("gives no line when the visitor's zone is unknown", () => {
		expect(visitorZoneLine(startsAt, "Not/AZone")).toBeNull();
	});
});
