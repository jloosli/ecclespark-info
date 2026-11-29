import { describe, expect, it } from "vitest";
import { broadcastsForPage, type Broadcast } from "./broadcasts";

const now = new Date("2026-12-06T18:00:00Z"); // Sunday 11:00 AM MST

function broadcast(overrides: Partial<Broadcast> = {}): Broadcast {
	return {
		title: "Sacrament Meeting",
		startsAt: new Date("2026-12-06T17:00:00Z"),
		link: "https://example.com/join",
		published: true,
		...overrides,
	};
}

describe("broadcastsForPage", () => {
	it("shows no hero and nothing coming up when there are no Broadcasts", () => {
		expect(broadcastsForPage([], now)).toEqual({ hero: null, alsoComingUp: [] });
	});

	const startsAt = new Date("2026-12-06T17:00:00Z");
	it.each([
		{ case: "before it starts", now: "2026-12-05T17:00:00Z", shown: true },
		{ case: "started under 24 h ago", now: "2026-12-06T20:00:00Z", shown: true },
		{ case: "1 ms before 24 h after the start", now: "2026-12-07T16:59:59.999Z", shown: true },
		{ case: "exactly 24 h after the start", now: "2026-12-07T17:00:00Z", shown: false },
		{ case: "25 h after the start", now: "2026-12-07T18:00:00Z", shown: false },
	])("$case: shown is $shown", ({ now, shown }) => {
		const { hero } = broadcastsForPage([broadcast({ startsAt })], new Date(now));
		expect(hero?.title ?? null).toBe(shown ? "Sacrament Meeting" : null);
	});

	it("makes a Broadcast that started under 24 h ago the hero, ahead of later ones", () => {
		const result = broadcastsForPage(
			[
				broadcast({ title: "Next week", startsAt: new Date("2026-12-13T17:00:00Z") }),
				broadcast({ title: "Today", startsAt: new Date("2026-12-06T17:00:00Z") }),
			],
			now,
		);
		expect(result.hero?.title).toBe("Today");
		expect(result.alsoComingUp.map((b) => b.title)).toEqual(["Next week"]);
	});

	it("leaves out unpublished Broadcasts", () => {
		const result = broadcastsForPage(
			[
				broadcast({ title: "Draft", published: false, startsAt: new Date("2026-12-07T17:00:00Z") }),
				broadcast({ title: "Published", startsAt: new Date("2026-12-13T17:00:00Z") }),
				broadcast({ title: "Draft 2", published: false, startsAt: new Date("2026-12-20T17:00:00Z") }),
			],
			now,
		);
		expect(result.hero?.title).toBe("Published");
		expect(result.alsoComingUp).toEqual([]);
	});

	it("lists Also coming up soonest first", () => {
		const result = broadcastsForPage(
			[
				broadcast({ title: "In three weeks", startsAt: new Date("2026-12-27T17:00:00Z") }),
				broadcast({ title: "In one week", startsAt: new Date("2026-12-13T17:00:00Z") }),
				broadcast({ title: "Tomorrow", startsAt: new Date("2026-12-07T17:00:00Z") }),
				broadcast({ title: "In two weeks", startsAt: new Date("2026-12-20T17:00:00Z") }),
			],
			now,
		);
		expect(result.hero?.title).toBe("Tomorrow");
		expect(result.alsoComingUp.map((b) => b.title)).toEqual([
			"In one week",
			"In two weeks",
			"In three weeks",
		]);
	});

	it("gives the hero its link, start instant and Denver weekday, date, time and zone", () => {
		const { hero } = broadcastsForPage([broadcast()], now);
		expect(hero).toEqual({
			title: "Sacrament Meeting",
			link: "https://example.com/join",
			startsAt: "2026-12-06T17:00:00.000Z",
			weekday: "Sunday",
			date: "December 6",
			time: "10:00 AM",
			zone: "MST",
		});
	});

	it("gives each Also coming up row its link and Denver date, time and zone", () => {
		const { alsoComingUp } = broadcastsForPage(
			[
				broadcast(),
				broadcast({
					title: "Christmas program",
					startsAt: new Date("2026-12-20T18:30:00Z"),
					link: "https://example.com/christmas",
				}),
			],
			now,
		);
		expect(alsoComingUp).toEqual([
			{
				title: "Christmas program",
				link: "https://example.com/christmas",
				startsAt: "2026-12-20T18:30:00.000Z",
				weekday: "Sunday",
				date: "December 20",
				time: "11:30 AM",
				zone: "MST",
			},
		]);
	});

	// 2026: MDT starts Sun 8 March at 2:00 AM MST (09:00Z); MST returns Sun 1 November at 2:00 AM MDT (08:00Z).
	it.each([
		{ startsAt: "2026-03-08T08:30:00Z", weekday: "Sunday", date: "March 8", time: "1:30 AM", zone: "MST" },
		{ startsAt: "2026-03-08T09:00:00Z", weekday: "Sunday", date: "March 8", time: "3:00 AM", zone: "MDT" },
		{ startsAt: "2026-03-08T16:00:00Z", weekday: "Sunday", date: "March 8", time: "10:00 AM", zone: "MDT" },
		{ startsAt: "2026-11-01T07:30:00Z", weekday: "Sunday", date: "November 1", time: "1:30 AM", zone: "MDT" },
		{ startsAt: "2026-11-01T08:30:00Z", weekday: "Sunday", date: "November 1", time: "1:30 AM", zone: "MST" },
		{ startsAt: "2026-11-01T17:00:00Z", weekday: "Sunday", date: "November 1", time: "10:00 AM", zone: "MST" },
		{ startsAt: "2026-11-01T05:30:00Z", weekday: "Saturday", date: "October 31", time: "11:30 PM", zone: "MDT" },
	])("formats $startsAt as $weekday $date $time $zone in Denver", ({ startsAt, ...expected }) => {
		const start = new Date(startsAt);
		const { hero } = broadcastsForPage([broadcast({ startsAt: start })], new Date(start.getTime() - 1000));
		expect(hero).toMatchObject(expected);
	});
});
